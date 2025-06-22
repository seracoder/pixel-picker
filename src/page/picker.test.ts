import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pickFromPage } from './picker'
import type { PickResult } from '../lib/messages'

/**
 * Chrome injects `func` by calling toString() and evaluating the text in the page, so
 * anything the function references from module scope would be a ReferenceError there.
 * Indirect eval runs the source in the global scope, exactly like the page would.
 */
const injected = () => (0, eval)(`(${pickFromPage.toString()})`) as () => Promise<PickResult>

type Stub = { open: () => Promise<{ sRGBHex: string }> }

describe('pickFromPage (as injected)', () => {
  const sendMessage = vi.fn()
  const writeText = vi.fn()
  let open: Stub['open']

  beforeEach(() => {
    sendMessage.mockReset().mockResolvedValue({ copyText: null })
    writeText.mockReset().mockResolvedValue(undefined)
    open = vi.fn().mockResolvedValue({ sRGBHex: '#aabbcc' })
    // @ts-expect-error test stub
    globalThis.chrome = { runtime: { sendMessage } }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    Object.defineProperty(window, 'EyeDropper', {
      value: class {
        open = (...args: []) => open(...args)
      },
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    // @ts-expect-error cleanup
    delete window.EyeDropper
    // @ts-expect-error cleanup
    delete globalThis.chrome
    document.documentElement.querySelectorAll(':scope > div').forEach((el) => el.remove())
  })

  it('has no references to anything outside itself', async () => {
    await expect(injected()()).resolves.toEqual({ status: 'picked', hex: '#aabbcc' })
  })

  it('reports an unsupported browser', async () => {
    // @ts-expect-error test
    delete window.EyeDropper
    await expect(injected()()).resolves.toEqual({ status: 'unsupported' })
  })

  it('reports the color to the service worker and copies the text it returns', async () => {
    sendMessage.mockResolvedValue({ copyText: 'rgb(170, 187, 204)' })
    await injected()()
    expect(sendMessage).toHaveBeenCalledWith({ type: 'color-picked', hex: '#aabbcc' })
    expect(writeText).toHaveBeenCalledWith('rgb(170, 187, 204)')
  })

  it('does not copy when the service worker says auto-copy is off', async () => {
    await injected()()
    expect(writeText).not.toHaveBeenCalled()
  })

  it('still succeeds if the clipboard refuses', async () => {
    sendMessage.mockResolvedValue({ copyText: '#aabbcc' })
    writeText.mockRejectedValue(new Error('not focused'))
    await expect(injected()()).resolves.toMatchObject({ status: 'picked' })
  })

  it('treats Escape (AbortError) as a cancel', async () => {
    open = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' }))
    await expect(injected()()).resolves.toEqual({ status: 'cancelled' })
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('asks for a click when the page has no user gesture, then retries', async () => {
    open = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('gesture'), { name: 'NotAllowedError' }))
      .mockResolvedValueOnce({ sRGBHex: '#102030' })

    const pending = injected()()
    await vi.waitFor(() => expect(document.documentElement.lastElementChild?.tagName).toBe('DIV'))
    const overlay = document.documentElement.lastElementChild as HTMLElement
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    await expect(pending).resolves.toEqual({ status: 'picked', hex: '#102030' })
    expect(open).toHaveBeenCalledTimes(2)
    expect(document.documentElement.contains(overlay)).toBe(false)
  })

  it('cancels from the click overlay with Escape', async () => {
    open = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('gesture'), { name: 'NotAllowedError' }))
    const pending = injected()()
    await vi.waitFor(() => expect(document.documentElement.lastElementChild?.tagName).toBe('DIV'))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await expect(pending).resolves.toEqual({ status: 'cancelled' })
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('refuses to run twice at once and recovers afterwards', async () => {
    let release!: (v: { sRGBHex: string }) => void
    open = vi.fn(() => new Promise<{ sRGBHex: string }>((resolve) => (release = resolve)))
    const first = injected()()
    await expect(injected()()).resolves.toEqual({ status: 'busy' })
    release({ sRGBHex: '#000000' })
    await first
    open = vi.fn().mockResolvedValue({ sRGBHex: '#ffffff' })
    await expect(injected()()).resolves.toMatchObject({ status: 'picked' })
  })
})
