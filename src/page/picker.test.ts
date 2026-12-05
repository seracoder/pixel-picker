import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installPickRelay, openEyeDropperInMain } from './picker'

/**
 * Chrome injects `func` by calling toString() and evaluating the text in the page, so
 * anything the function references from module scope would be a ReferenceError there.
 * Indirect eval runs the source in the global scope, exactly like the page would.
 */
const injected = <T>(fn: () => T) => (0, eval)(`(${fn.toString()})`) as () => T

type Stub = { open: () => Promise<{ sRGBHex: string }> }

/** Waits for the MAIN-world eyedropper to post its pick, as the relay would receive it. */
const nextMessage = () =>
  new Promise<MessageEvent>((resolve) => {
    window.addEventListener('message', resolve, { once: true })
  })

describe('openEyeDropperInMain (as injected into the MAIN world)', () => {
  let open: Stub['open']

  beforeEach(() => {
    // The MAIN world has no chrome.* APIs: the eyedropper must not touch them, so the
    // global stays deleted and any reference would throw a ReferenceError.
    // @ts-expect-error test cleanup
    delete globalThis.chrome
    open = vi.fn().mockResolvedValue({ sRGBHex: '#aabbcc' })
    Object.defineProperty(window, 'EyeDropper', {
      value: class {
        open = (...args: []) => open(...args)
      },
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    // @ts-expect-error test cleanup
    delete window.EyeDropper
    // @ts-expect-error test cleanup
    delete window.__pixelPickerBusy
    document.documentElement.querySelectorAll(':scope > div').forEach((el) => el.remove())
  })

  it('has no references to anything outside itself', async () => {
    const posted = nextMessage()
    await expect(injected(openEyeDropperInMain)()).resolves.toEqual({
      status: 'picked',
      hex: '#aabbcc',
    })
    await expect(posted).resolves.toMatchObject({
      data: { source: 'pixel-picker', hex: '#aabbcc' },
    })
  })

  it('reports an unsupported browser', async () => {
    // @ts-expect-error test cleanup
    delete window.EyeDropper
    await expect(injected(openEyeDropperInMain)()).resolves.toEqual({ status: 'unsupported' })
  })

  it('posts nothing when the pick is cancelled', async () => {
    open = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' }))
    const listener = vi.fn()
    window.addEventListener('message', listener)
    await expect(injected(openEyeDropperInMain)()).resolves.toEqual({ status: 'cancelled' })
    expect(listener).not.toHaveBeenCalled()
    window.removeEventListener('message', listener)
  })

  it('asks for a click when the page has no user gesture, then retries', async () => {
    open = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('gesture'), { name: 'NotAllowedError' }))
      .mockResolvedValueOnce({ sRGBHex: '#102030' })

    const pending = injected(openEyeDropperInMain)()
    const posted = nextMessage()
    await vi.waitFor(() => expect(document.documentElement.lastElementChild?.tagName).toBe('DIV'))
    const overlay = document.documentElement.lastElementChild as HTMLElement
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    await expect(pending).resolves.toEqual({ status: 'picked', hex: '#102030' })
    await expect(posted).resolves.toMatchObject({ data: { hex: '#102030' } })
    expect(open).toHaveBeenCalledTimes(2)
    expect(document.documentElement.contains(overlay)).toBe(false)
  })

  it('cancels from the click overlay with Escape', async () => {
    open = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('gesture'), { name: 'NotAllowedError' }))
    const pending = injected(openEyeDropperInMain)()
    await vi.waitFor(() => expect(document.documentElement.lastElementChild?.tagName).toBe('DIV'))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await expect(pending).resolves.toEqual({ status: 'cancelled' })
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('refuses to run twice at once and recovers afterwards', async () => {
    let release!: (v: { sRGBHex: string }) => void
    open = vi.fn(() => new Promise<{ sRGBHex: string }>((resolve) => (release = resolve)))
    const first = injected(openEyeDropperInMain)()
    await expect(injected(openEyeDropperInMain)()).resolves.toEqual({ status: 'busy' })
    release({ sRGBHex: '#000000' })
    await first
    open = vi.fn().mockResolvedValue({ sRGBHex: '#ffffff' })
    await expect(injected(openEyeDropperInMain)()).resolves.toMatchObject({ status: 'picked' })
  })
})

describe('installPickRelay (as injected into the isolated world)', () => {
  const sendMessage = vi.fn()
  const writeText = vi.fn()

  const install = () => injected(installPickRelay)()
  /** The relay registers itself on the window so re-injections can replace it. */
  const relayRef = () =>
    (window as { __pixelPickerRelay?: (event: MessageEvent) => void }).__pixelPickerRelay
  /**
   * Delivers the message the way Chrome does — with `source` set to the posting window.
   * (jsdom's own postMessage leaves `source` null, which the relay rightly rejects.)
   */
  const post = (data: unknown) =>
    window.dispatchEvent(new MessageEvent('message', { source: window, data }))
  /** The relay builds a closed shadow root; open it so tests can read the toast text. */
  const toastText = () =>
    [...document.documentElement.querySelectorAll<HTMLElement>(':scope > div')]
      .map((host) => host.shadowRoot?.textContent ?? '')
      .join('')

  beforeEach(() => {
    const original = Element.prototype.attachShadow
    vi.spyOn(Element.prototype, 'attachShadow').mockImplementation(function (
      this: Element,
      init: ShadowRootInit,
    ) {
      // Open the root so tests can read the toast text.
      return original.call(this, { ...init, mode: 'open' })
    })
    sendMessage.mockReset().mockResolvedValue({ copyText: null })
    writeText.mockReset().mockResolvedValue(undefined)
    // @ts-expect-error test stub
    globalThis.chrome = { runtime: { sendMessage } }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    const relay = (window as { __pixelPickerRelay?: (event: MessageEvent) => void })
      .__pixelPickerRelay
    if (relay) window.removeEventListener('message', relay)
    // @ts-expect-error test cleanup
    delete window.__pixelPickerRelay
    // @ts-expect-error cleanup
    delete globalThis.chrome
    document.documentElement.querySelectorAll(':scope > div').forEach((el) => el.remove())
  })

  it('forwards a pick to the service worker and toasts it', async () => {
    install()
    post({ source: 'pixel-picker', hex: '#aabbcc' })
    await vi.waitFor(() =>
      expect(sendMessage).toHaveBeenCalledWith({ type: 'color-picked', hex: '#aabbcc' }),
    )
    await vi.waitFor(() => expect(toastText()).toContain('Picked #aabbcc'))
  })

  it('ignores messages that are not ours', () => {
    install()
    post({ source: 'other-extension', hex: '#aabbcc' })
    post({ hex: '#aabbcc' })
    post('#aabbcc')
    expect(sendMessage).not.toHaveBeenCalled()
    expect(relayRef()).toBeDefined()
  })

  it('copies the text the service worker returns', async () => {
    sendMessage.mockResolvedValue({ copyText: 'rgb(170, 187, 204)' })
    install()
    post({ source: 'pixel-picker', hex: '#aabbcc' })
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith('rgb(170, 187, 204)'))
    await vi.waitFor(() => expect(toastText()).toContain('Copied rgb(170, 187, 204)'))
  })

  it('still toasts if the clipboard refuses', async () => {
    sendMessage.mockResolvedValue({ copyText: '#aabbcc' })
    writeText.mockRejectedValue(new Error('not focused'))
    install()
    post({ source: 'pixel-picker', hex: '#aabbcc' })
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled())
    await vi.waitFor(() => expect(toastText()).toContain('Picked #aabbcc'))
  })

  it('still toasts if the service worker is unreachable', async () => {
    sendMessage.mockRejectedValue(new Error('extension reloaded'))
    install()
    post({ source: 'pixel-picker', hex: '#aabbcc' })
    await vi.waitFor(() => expect(toastText()).toContain('Picked #aabbcc'))
  })

  it('goes quiet after handing over one pick', async () => {
    install()
    post({ source: 'pixel-picker', hex: '#aabbcc' })
    await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(1))
    post({ source: 'pixel-picker', hex: '#112233' })
    expect(sendMessage).toHaveBeenCalledTimes(1)
    expect(relayRef()).toBeUndefined()
  })

  it('replaces a relay from a previous injection instead of doubling it', async () => {
    install()
    install()
    post({ source: 'pixel-picker', hex: '#aabbcc' })
    await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(1))
    post({ source: 'pixel-picker', hex: '#112233' })
    expect(sendMessage).toHaveBeenCalledTimes(1)
  })
})
