import { installPickRelay, openEyeDropperInMain } from '../page/picker'
import { recordPick } from './storage'
import { extractPagePalette, type PagePaletteResult } from '../page/palette'
import type { PickResult } from './messages'

export type PickOutcome =
  | { status: 'picked'; hex: string; via: 'page' | 'popup' }
  | { status: 'cancelled' }
  | { status: 'unsupported' }

export const hasScripting = () =>
  typeof chrome !== 'undefined' && !!chrome.scripting?.executeScript && !!chrome.tabs?.query

const getActiveTabId = async (): Promise<number | undefined> => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
  return tab?.id
}

/** Fallback when the page can't be scripted (chrome:// pages, the Web Store, PDFs...). */
async function pickInPopup(): Promise<PickOutcome> {
  const EyeDropperCtor = (
    window as unknown as {
      EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> }
    }
  ).EyeDropper
  if (!EyeDropperCtor) return { status: 'unsupported' }
  try {
    const { sRGBHex } = await new EyeDropperCtor().open()
    const hex = await recordPick(sRGBHex)
    return hex ? { status: 'picked', hex, via: 'popup' } : { status: 'cancelled' }
  } catch {
    return { status: 'cancelled' }
  }
}

/**
 * Starts the eyedropper. It runs inside the page when it can (so the popup closing doesn't
 * matter and the call carries the user's click as a gesture) and falls back to the popup.
 * When it succeeds in the page, the relay has already handed the color to the service
 * worker, which saved it — the relay survives the popup closing.
 */
export async function pickColor(): Promise<PickOutcome> {
  if (hasScripting()) {
    try {
      const tabId = await getActiveTabId()
      if (tabId !== undefined) {
        await chrome.scripting.executeScript({ target: { tabId }, func: installPickRelay })
        const [injection] = await chrome.scripting.executeScript({
          target: { tabId },
          world: 'MAIN',
          func: openEyeDropperInMain,
        })
        const result = injection?.result as PickResult | undefined
        if (result?.status === 'picked') return { status: 'picked', hex: result.hex, via: 'page' }
        if (result?.status === 'cancelled' || result?.status === 'busy') {
          return { status: 'cancelled' }
        }
      }
    } catch {
      // Restricted page: fall through to the popup's own eyedropper.
    }
  }
  return pickInPopup()
}

export type ScanOutcome = { ok: true; result: PagePaletteResult } | { ok: false; message: string }

/** Reads the active tab's most-used colors. Needs the activeTab permission (granted by opening the popup). */
export async function scanPage(): Promise<ScanOutcome> {
  if (!hasScripting()) {
    return { ok: false, message: 'Scanning a page only works in the installed extension.' }
  }
  try {
    const tabId = await getActiveTabId()
    if (tabId === undefined) return { ok: false, message: 'No active tab to scan.' }
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId },
      func: extractPagePalette,
    })
    const result = injection?.result as PagePaletteResult | undefined
    return result
      ? { ok: true, result }
      : { ok: false, message: 'The page didn’t return any colors. Try reloading it.' }
  } catch {
    return {
      ok: false,
      message: 'Pixel Picker can’t read this page. Switch to a regular website tab and try again.',
    }
  }
}
