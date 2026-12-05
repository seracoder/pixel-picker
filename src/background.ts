import { formatColor } from './lib/color/format'
import { hexToRgb, rgbToHex } from './lib/color/convert'
import { readableTextColor } from './lib/color/contrast'
import type { ColorPickedReply, ExtensionMessage, PickResult } from './lib/messages'
import { getSettings, recordPick } from './lib/storage'
import { installPickRelay, openEyeDropperInMain } from './page/picker'

const MENU_ID = 'pick-color'

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: 'Pick color from page',
      contexts: ['all'],
    })
  })
})

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID) void pickOnTab(tab?.id)
})

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'pick-color') void pickOnTab(tab?.id)
})

chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
  if (message?.type !== 'color-picked') return false
  void handlePicked(message.hex).then(sendResponse)
  return true // keep the channel open for the async reply
})

async function handlePicked(hex: string): Promise<ColorPickedReply> {
  const saved = await recordPick(hex)
  if (!saved) return { copyText: null }
  const rgb = hexToRgb(saved)!
  flashBadge('✓', saved, rgbToHex(readableTextColor(rgb)))
  const settings = await getSettings()
  return { copyText: settings.autoCopy ? formatColor(rgb, settings.defaultFormat) : null }
}

async function pickOnTab(tabId?: number) {
  try {
    const id = tabId ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0]?.id
    if (id === undefined) return
    // The relay first (it receives the pick), then the eyedropper in the page's MAIN
    // world — the only world that exposes the EyeDropper constructor (see page/picker.ts).
    await chrome.scripting.executeScript({ target: { tabId: id }, func: installPickRelay })
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: id },
      world: 'MAIN',
      func: openEyeDropperInMain,
    })
    if ((injection?.result as PickResult | undefined)?.status === 'unsupported') {
      flashBadge('!', '#b91c1c', '#ffffff')
    }
  } catch {
    // chrome:// pages, the Web Store and similar can't be scripted.
    flashBadge('✕', '#b91c1c', '#ffffff')
  }
}

/** Briefly shows a colored badge on the toolbar icon as lightweight feedback. */
function flashBadge(text: string, background: string, foreground: string, ms = 3000) {
  void chrome.action.setBadgeText({ text })
  void chrome.action.setBadgeBackgroundColor({ color: background })
  try {
    void chrome.action.setBadgeTextColor({ color: foreground })
  } catch {
    // Not available before Chrome 110.
  }
  setTimeout(() => void chrome.action.setBadgeText({ text: '' }), ms)
}
