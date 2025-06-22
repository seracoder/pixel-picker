import type { ColorPickedReply, PickResult } from '../lib/messages'

/**
 * Runs the native EyeDropper inside the active tab.
 *
 * Injected with `chrome.scripting.executeScript({ func: pickFromPage })`. Chrome
 * serialises the function with toString() and evaluates it in the page, so it MUST
 * stay fully self-contained: it may not reference imports or module-level values
 * (type-only imports are fine, they are erased). A unit test enforces this.
 *
 * EyeDropper.open() needs a user gesture. A toolbar click or keyboard shortcut may
 * not give the page one, so on NotAllowedError we show a small "click to start"
 * overlay; that click is a real gesture and the second attempt succeeds.
 */
export async function pickFromPage(): Promise<PickResult> {
  type EyeDropperLike = { open(): Promise<{ sRGBHex: string }> }
  const scope = window as unknown as {
    EyeDropper?: new () => EyeDropperLike
    __pixelPickerBusy?: boolean
  }

  if (!scope.EyeDropper) return { status: 'unsupported' }
  if (scope.__pixelPickerBusy) return { status: 'busy' }
  scope.__pixelPickerBusy = true

  // A closed shadow root keeps the page's CSS out of our UI (and ours out of the page).
  const mount = (hostStyle: string, build: (root: ShadowRoot) => void) => {
    const host = document.createElement('div')
    host.style.cssText = `all:initial;position:fixed;z-index:2147483647;${hostStyle}`
    build(host.attachShadow({ mode: 'closed' }))
    document.documentElement.appendChild(host)
    return host
  }

  const waitForClick = () =>
    new Promise<boolean>((resolve) => {
      const host = mount('inset:0;cursor:crosshair;', (root) => {
        const style = document.createElement('style')
        style.textContent =
          ':host{display:block}.veil{position:fixed;inset:0;background:rgba(15,23,42,.35);' +
          'display:flex;align-items:center;justify-content:center}' +
          '.card{padding:12px 18px;border-radius:12px;background:#111827;color:#fff;' +
          'font:500 14px/1.3 system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.35)}'
        const veil = document.createElement('div')
        veil.className = 'veil'
        const card = document.createElement('div')
        card.className = 'card'
        card.textContent = 'Click anywhere to start the eyedropper. Press Esc to cancel.'
        veil.appendChild(card)
        root.append(style, veil)
      })
      const finish = (ok: boolean) => {
        host.remove()
        window.removeEventListener('keydown', onKey, true)
        resolve(ok)
      }
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          finish(false)
        }
      }
      host.addEventListener(
        'click',
        (event) => {
          event.preventDefault()
          event.stopPropagation()
          finish(true)
        },
        true,
      )
      window.addEventListener('keydown', onKey, true)
    })

  const showToast = (hex: string, message: string) => {
    const host = mount('right:16px;bottom:16px;pointer-events:none;', (root) => {
      const style = document.createElement('style')
      style.textContent =
        '.toast{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;' +
        'background:#111827;color:#fff;font:500 13px/1.2 system-ui,sans-serif;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.25)}' +
        '.chip{width:18px;height:18px;border-radius:5px;border:1px solid rgba(255,255,255,.4)}'
      const toast = document.createElement('div')
      toast.className = 'toast'
      const chip = document.createElement('span')
      chip.className = 'chip'
      chip.style.background = hex
      const text = document.createElement('span')
      text.textContent = message
      toast.append(chip, text)
      root.append(style, toast)
    })
    setTimeout(() => host.remove(), 2200)
  }

  try {
    const dropper = new scope.EyeDropper()
    let hex: string
    try {
      hex = (await dropper.open()).sRGBHex
    } catch (error) {
      if ((error as { name?: string } | null)?.name !== 'NotAllowedError') {
        return { status: 'cancelled' }
      }
      if (!(await waitForClick())) return { status: 'cancelled' }
      try {
        hex = (await dropper.open()).sRGBHex
      } catch {
        return { status: 'cancelled' }
      }
    }

    let message = `Picked ${hex}`
    try {
      const reply = (await chrome.runtime.sendMessage({ type: 'color-picked', hex })) as
        ColorPickedReply | undefined
      if (reply?.copyText) {
        try {
          await navigator.clipboard.writeText(reply.copyText)
          message = `Copied ${reply.copyText}`
        } catch {
          // The page may not be focused; the color is still saved.
        }
      }
    } catch {
      // The extension was reloaded while the picker was open.
    }

    showToast(hex, message)
    return { status: 'picked', hex }
  } finally {
    scope.__pixelPickerBusy = false
  }
}
