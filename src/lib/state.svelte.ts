import { hexToRgb, normalizeHex, BLACK, type RGB } from './color/convert'
import { formatColor, type ColorFormat } from './color/format'
import { pickColor } from './pick'
import {
  DEFAULT_COLOR,
  DEFAULT_SETTINGS,
  MAX_SAVED,
  addRecentColor,
  getRecentColors,
  getSettings,
  getValue,
  onStorageChange,
  recordPick,
  removeRecentColor,
  sanitizeColors,
  sanitizePalettes,
  sanitizeSettings,
  setValue,
  type SavedPalette,
  type Settings,
} from './storage'

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

/** Everything the popup shows, kept in one place and synced with chrome.storage. */
class AppState {
  current = $state(DEFAULT_COLOR)
  recent = $state<string[]>([])
  saved = $state<SavedPalette[]>([])
  settings = $state<Settings>({ ...DEFAULT_SETTINGS })
  loaded = $state(false)

  picking = $state(false)
  pickError = $state<string | null>(null)
  toast = $state<{ id: number; message: string } | null>(null)

  rgb: RGB = $derived(hexToRgb(this.current) ?? BLACK)

  #toastTimer: ReturnType<typeof setTimeout> | undefined
  #toastId = 0

  /** Loads saved data and starts listening for changes made elsewhere. Returns a cleanup function. */
  async init(): Promise<() => void> {
    const [current, recent, saved, settings] = await Promise.all([
      getValue('currentColor', DEFAULT_COLOR),
      getRecentColors(),
      getValue('savedPalettes', []),
      getSettings(),
    ])
    this.current = normalizeHex(current) ?? DEFAULT_COLOR
    this.recent = recent
    this.saved = sanitizePalettes(saved)
    this.settings = settings
    this.loaded = true

    return onStorageChange((changes) => {
      if ('currentColor' in changes) {
        this.current = normalizeHex(String(changes.currentColor)) ?? this.current
      }
      if ('recentColors' in changes) this.recent = sanitizeColors(changes.recentColors)
      if ('savedPalettes' in changes) this.saved = sanitizePalettes(changes.savedPalettes)
      if ('settings' in changes) this.settings = sanitizeSettings(changes.settings)
    })
  }

  // -- Feedback -------------------------------------------------------------

  notify(message: string) {
    clearTimeout(this.#toastTimer)
    this.toast = { id: ++this.#toastId, message }
    this.#toastTimer = setTimeout(() => (this.toast = null), 1800)
  }

  async copy(text: string, label = text) {
    try {
      await navigator.clipboard.writeText(text)
      this.notify(`Copied ${label}`)
    } catch {
      this.notify('Couldn’t copy. Click the popup and try again.')
    }
  }

  /** Copies a color in the default format. */
  copyColor(hex: string, format: ColorFormat = this.settings.defaultFormat) {
    const rgb = hexToRgb(hex)
    if (rgb) void this.copy(formatColor(rgb, format))
  }

  // -- Colors ----------------------------------------------------------------

  select(hex: string) {
    const normalized = normalizeHex(hex)
    if (!normalized) return
    this.current = normalized
    void setValue('currentColor', normalized)
  }

  async pick() {
    if (this.picking) return
    this.picking = true
    this.pickError = null
    try {
      const outcome = await pickColor()
      if (outcome.status === 'unsupported') {
        this.pickError = 'This browser has no eyedropper. Use Chrome or Edge 95 or newer.'
      } else if (outcome.status === 'picked') {
        // The service worker already saved page picks; popup picks are saved by pickColor.
        this.current = outcome.hex
        this.recent = await getRecentColors()
        if (outcome.via === 'popup') {
          if (this.settings.autoCopy) this.copyColor(outcome.hex)
          else this.notify(`Picked ${outcome.hex}`)
        }
      }
    } finally {
      this.picking = false
    }
  }

  /** Adds a color to the history and makes it current (used for manual entry and random colors). */
  async adopt(hex: string) {
    const saved = await recordPick(hex)
    if (!saved) return
    this.current = saved
    this.recent = await getRecentColors()
  }

  async removeRecent(hex: string) {
    this.recent = await removeRecentColor(hex)
  }

  async clearRecent() {
    this.recent = []
    await setValue('recentColors', [])
  }

  /** Records a color in the history without changing the current one. */
  async remember(hex: string) {
    this.recent = await addRecentColor(hex)
  }

  // -- Palettes --------------------------------------------------------------

  savePalette(name: string, colors: string[]) {
    const palette: SavedPalette = { id: newId(), name, colors: [...colors], createdAt: Date.now() }
    this.saved = [palette, ...this.saved].slice(0, MAX_SAVED)
    void setValue('savedPalettes', $state.snapshot(this.saved))
    this.notify('Palette saved')
  }

  deletePalette(id: string) {
    this.saved = this.saved.filter((p) => p.id !== id)
    void setValue('savedPalettes', $state.snapshot(this.saved))
  }

  clearPalettes() {
    this.saved = []
    void setValue('savedPalettes', [])
  }

  // -- Settings --------------------------------------------------------------

  updateSettings(patch: Partial<Settings>) {
    this.settings = sanitizeSettings({ ...this.settings, ...patch })
    void setValue('settings', $state.snapshot(this.settings))
  }
}

export const app = new AppState()
