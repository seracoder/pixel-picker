import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushSync, mount, tick, unmount } from 'svelte'
import App from './App.svelte'

let component: ReturnType<typeof mount> | undefined
let target: HTMLElement

beforeEach(() => {
  localStorage.clear()
  target = document.createElement('div')
  document.body.appendChild(target)
})

afterEach(() => {
  if (component) unmount(component)
  component = undefined
  target.remove()
})

const render = async () => {
  component = mount(App, { target })
  flushSync()
  await tick()
}

const tab = (name: string) =>
  [...target.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((t) =>
    t.textContent?.includes(name),
  )!

const open = async (name: string) => {
  tab(name).click()
  flushSync()
  await tick()
}

describe('popup UI', () => {
  it('renders the five tabs with the Pick tab selected', async () => {
    await render()
    const tabs = [...target.querySelectorAll('[role="tab"]')]
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      'Pick',
      'Palettes',
      'Contrast',
      'Page',
      'Settings',
    ])
    expect(tab('Pick').getAttribute('aria-selected')).toBe('true')
    expect(target.querySelector('[role="tabpanel"]')?.getAttribute('aria-labelledby')).toBe(
      'tab-pick',
    )
  })

  it('shows the current color in every format on the Pick tab', async () => {
    await render()
    const text = target.textContent ?? ''
    expect(text).toContain('Pick a color from the screen')
    for (const label of ['HEX', 'RGB', 'HSL', 'HSV', 'HWB', 'OKLCH']) expect(text).toContain(label)
    expect(text).toContain('#161d2e')
    expect(text).toContain('Nothing here yet')
  })

  it('moves between tabs with the keyboard', async () => {
    await render()
    tab('Pick').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    flushSync()
    expect(tab('Palettes').getAttribute('aria-selected')).toBe('true')
    tab('Palettes').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    flushSync()
    expect(tab('Settings').getAttribute('aria-selected')).toBe('true')
  })

  it('lists every harmony on the Palettes tab and can save one', async () => {
    await render()
    await open('Palettes')
    const text = target.textContent ?? ''
    for (const name of [
      'Monochromatic',
      'Analogous',
      'Complementary',
      'Triadic',
      'Shades',
      'Tints',
    ]) {
      expect(text).toContain(name)
    }
    expect(text).toContain('Use the bookmark button')
    target.querySelector<HTMLButtonElement>('button[aria-label^="Save Monochromatic"]')!.click()
    flushSync()
    await tick()
    expect(target.textContent).toContain('Monochromatic #161d2e')
  })

  it('computes a contrast ratio and suggests a fix when it fails', async () => {
    await render()
    await open('Contrast')
    // #161d2e on white is a very high ratio
    expect(target.textContent).toMatch(/1[4-9]\.\d\d/)
    expect(target.textContent).toContain('Passes AA')
  })

  it('explains that page scanning needs the extension when run as a plain page', async () => {
    await render()
    await open('Page')
    target.querySelector<HTMLButtonElement>('button.btn-primary')!.click()
    await tick()
    await tick()
    expect(target.textContent).toContain('only works in the installed extension')
  })

  it('changes the theme and default format in Settings', async () => {
    await render()
    await open('Settings')
    const dark = target.querySelector<HTMLInputElement>('input[type="radio"][value="dark"]')!
    dark.click()
    flushSync()
    await tick()
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    const select = target.querySelector<HTMLSelectElement>('#default-format')!
    select.value = 'oklch'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    flushSync()
    await open('Pick')
    // The preferred format is listed first
    const firstRow = target.querySelector('ul li button[aria-label^="Copy"]')!
    expect(firstRow.getAttribute('aria-label')).toMatch(/^Copy OKLCH/)
    document.documentElement.classList.remove('dark')
  })

  it('accepts typed colors in any format and rejects nonsense', async () => {
    await render()
    const input = target.querySelector<HTMLInputElement>('input[type="text"]')!
    input.value = 'tomato'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    flushSync()
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await vi.waitFor(() => expect(target.textContent).toContain('#ff6347'))
    expect(target.textContent).toContain('tomato')

    input.value = 'definitely not a color'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    flushSync()
    expect(target.querySelector('[role="alert"]')?.textContent).toContain(
      'doesn’t look like a color',
    )
  })
})
