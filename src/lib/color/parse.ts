import { CSS_COLORS } from './css-colors'
import { clamp, hexToRgb, hslToRgb, oklchToRgb, roundRgb, type RGB } from './convert'

const FUNCTION_RE = /^(rgba?|hsla?|oklch)\(\s*([^)]*?)\s*\)$/

const toNumber = (token: string): number | null => {
  const cleaned = token.replace(/(%|deg)$/, '')
  if (cleaned === '') return null
  const value = Number(cleaned)
  return Number.isFinite(value) ? value : null
}

const channel = (token: string): number | null => {
  const value = toNumber(token)
  if (value === null) return null
  return token.endsWith('%') ? (value / 100) * 255 : value
}

/**
 * Parses any color a person is likely to paste: hex (3, 4, 6 or 8 digits),
 * rgb()/rgba(), hsl()/hsla(), oklch() and CSS color names. Alpha is ignored.
 * Returns whole-number sRGB channels, or null when the text is not a color.
 */
export const parseColor = (input: string): RGB | null => {
  const text = input.trim().toLowerCase()
  if (!text) return null

  const named = CSS_COLORS[text]
  if (named) return hexToRgb(named)

  const hex = hexToRgb(text)
  if (hex) return hex

  const match = FUNCTION_RE.exec(text)
  if (!match) return null
  const parts = match[2].split(/[\s,/]+/).filter(Boolean)
  if (parts.length < 3 || parts.length > 4) return null

  const fn = match[1]
  if (fn.startsWith('rgb')) {
    const [r, g, b] = [channel(parts[0]), channel(parts[1]), channel(parts[2])]
    if (r === null || g === null || b === null) return null
    return roundRgb({ r, g, b })
  }

  if (fn.startsWith('hsl')) {
    const [h, s, l] = [toNumber(parts[0]), toNumber(parts[1]), toNumber(parts[2])]
    if (h === null || s === null || l === null) return null
    return roundRgb(hslToRgb({ h, s, l }))
  }

  // oklch(L C H) where L is 0-1 or a percentage
  const lightness = toNumber(parts[0])
  const chroma = toNumber(parts[1])
  const hue = toNumber(parts[2])
  if (lightness === null || chroma === null || hue === null) return null
  const l = clamp(parts[0].endsWith('%') ? lightness / 100 : lightness, 0, 1)
  return roundRgb(oklchToRgb({ l, c: Math.max(0, chroma), h: hue }))
}
