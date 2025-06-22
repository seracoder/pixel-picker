import type { Theme } from './storage'

const CACHE_KEY = 'pixelpicker:theme'

/** The last chosen theme, read synchronously so the popup never flashes the wrong colors. */
export const cachedTheme = (): Theme => {
  try {
    const value = localStorage.getItem(CACHE_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

/** Applies the theme to <html>. Returns a cleanup function (it listens to the OS setting for "system"). */
export function applyTheme(theme: Theme): () => void {
  const root = document.documentElement
  const media =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
  const update = () =>
    root.classList.toggle('dark', theme === 'dark' || (theme === 'system' && !!media?.matches))
  update()
  try {
    localStorage.setItem(CACHE_KEY, theme)
  } catch {
    // Storage can be unavailable; the theme still applies for this session.
  }
  if (theme !== 'system' || !media) return () => {}
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}
