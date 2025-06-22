import { isColorFormat, type ColorFormat } from './color/format'
import { normalizeHex } from './color/convert'

export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  theme: Theme
  /** Format used by quick-copy actions (palette swatches, auto-copy, shortcut). */
  defaultFormat: ColorFormat
  /** Copy the picked color to the clipboard right away. */
  autoCopy: boolean
}

export interface SavedPalette {
  id: string
  name: string
  colors: string[]
  createdAt: number
}

export const DEFAULT_COLOR = '#161d2e'
export const MAX_RECENT = 18
export const MAX_SAVED = 30

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  defaultFormat: 'hex',
  autoCopy: false,
}

export interface StorageShape {
  recentColors: string[]
  currentColor: string
  settings: Settings
  savedPalettes: SavedPalette[]
}
export type StorageKey = keyof StorageShape
export type StorageChanges = Partial<Record<StorageKey, unknown>>

const KEYS: StorageKey[] = ['recentColors', 'currentColor', 'settings', 'savedPalettes']
const LOCAL_PREFIX = 'pixelpicker:'

/**
 * Inside the extension we use chrome.storage.local. When the popup is opened as a
 * plain web page (`pnpm dev`) the same API falls back to localStorage, so the UI can
 * be developed in a normal browser tab.
 */
const hasChromeStorage = () => typeof chrome !== 'undefined' && !!chrome.storage?.local

export async function getValue<K extends StorageKey>(
  key: K,
  fallback: StorageShape[K],
): Promise<StorageShape[K]> {
  try {
    if (hasChromeStorage()) {
      const result = await chrome.storage.local.get(key)
      return (result[key] as StorageShape[K] | undefined) ?? fallback
    }
    const raw = localStorage.getItem(LOCAL_PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as StorageShape[K])
  } catch {
    return fallback
  }
}

export async function setValue<K extends StorageKey>(
  key: K,
  value: StorageShape[K],
): Promise<void> {
  try {
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [key]: value })
    } else {
      localStorage.setItem(LOCAL_PREFIX + key, JSON.stringify(value))
    }
  } catch (error) {
    console.warn('Pixel Picker: could not save', key, error)
  }
}

/** Calls back whenever another part of the extension (e.g. the service worker) writes to storage. */
export function onStorageChange(callback: (changes: StorageChanges) => void): () => void {
  if (hasChromeStorage()) {
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: chrome.storage.AreaName,
    ) => {
      if (area !== 'local') return
      const mapped: StorageChanges = {}
      for (const key of KEYS) {
        if (key in changes) mapped[key] = changes[key].newValue
      }
      if (Object.keys(mapped).length) callback(mapped)
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }
  const listener = (event: StorageEvent) => {
    const key = event.key?.replace(LOCAL_PREFIX, '') as StorageKey | undefined
    if (key && KEYS.includes(key) && event.newValue !== null) {
      callback({ [key]: JSON.parse(event.newValue) })
    }
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

// ---------------------------------------------------------------------------
// Validation: storage can contain anything after a bad update or a manual edit.
// ---------------------------------------------------------------------------

export function sanitizeSettings(value: unknown): Settings {
  const input = (value && typeof value === 'object' ? value : {}) as Partial<Settings>
  return {
    theme: input.theme === 'light' || input.theme === 'dark' ? input.theme : 'system',
    defaultFormat: isColorFormat(input.defaultFormat)
      ? input.defaultFormat
      : DEFAULT_SETTINGS.defaultFormat,
    autoCopy: input.autoCopy === true,
  }
}

export function sanitizeColors(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const hex = typeof item === 'string' ? normalizeHex(item) : null
    return hex ? [hex] : []
  })
}

export function sanitizePalettes(value: unknown): SavedPalette[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const { id, name, colors, createdAt } = item as Partial<SavedPalette>
    const clean = sanitizeColors(colors)
    if (typeof id !== 'string' || typeof name !== 'string' || clean.length === 0) return []
    return [{ id, name, colors: clean, createdAt: typeof createdAt === 'number' ? createdAt : 0 }]
  })
}

// ---------------------------------------------------------------------------
// Helpers shared by the popup and the service worker
// ---------------------------------------------------------------------------

export const getSettings = async (): Promise<Settings> =>
  sanitizeSettings(await getValue('settings', DEFAULT_SETTINGS))

export const getRecentColors = async (): Promise<string[]> =>
  sanitizeColors(await getValue('recentColors', []))

export async function addRecentColor(hex: string): Promise<string[]> {
  const normalized = normalizeHex(hex)
  const recent = await getRecentColors()
  if (!normalized) return recent
  const next = [normalized, ...recent.filter((c) => c !== normalized)].slice(0, MAX_RECENT)
  await setValue('recentColors', next)
  return next
}

export async function removeRecentColor(hex: string): Promise<string[]> {
  const next = (await getRecentColors()).filter((c) => c !== hex)
  await setValue('recentColors', next)
  return next
}

/** Records a picked color: it becomes the current color and goes to the top of the history. */
export async function recordPick(hex: string): Promise<string | null> {
  const normalized = normalizeHex(hex)
  if (!normalized) return null
  await addRecentColor(normalized)
  await setValue('currentColor', normalized)
  return normalized
}
