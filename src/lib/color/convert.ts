export interface RGB {
  r: number
  g: number
  b: number
}
export interface HSL {
  h: number
  s: number
  l: number
}
export interface HSV {
  h: number
  s: number
  v: number
}
export interface HWB {
  h: number
  w: number
  b: number
}
export interface OKLab {
  l: number
  a: number
  b: number
}
export interface OKLCH {
  l: number
  c: number
  h: number
}

export const BLACK: RGB = { r: 0, g: 0, b: 0 }
export const WHITE: RGB = { r: 255, g: 255, b: 255 }

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

export const normalizeHue = (h: number) => ((h % 360) + 360) % 360

export const roundTo = (value: number, digits = 0) => {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

// ---------------------------------------------------------------------------
// HEX <-> RGB
// ---------------------------------------------------------------------------

const HEX_RE = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i

/** Parses #rgb, #rgba, #rrggbb and #rrggbbaa (alpha is ignored). The # is optional. */
export const hexToRgb = (hex: string): RGB | null => {
  const match = HEX_RE.exec(hex.trim())
  if (!match) return null
  let digits = match[1]
  if (digits.length <= 4) {
    digits = [...digits].map((c) => c + c).join('')
  }
  const value = parseInt(digits.slice(0, 6), 16)
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 }
}

const channelToHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')

/** Always returns a lowercase #rrggbb string. */
export const rgbToHex = ({ r, g, b }: RGB): string =>
  `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`

/** Returns a normalised #rrggbb string, or null when the input is not a hex color. */
export const normalizeHex = (hex: string): string | null => {
  const rgb = hexToRgb(hex)
  return rgb ? rgbToHex(rgb) : null
}

// ---------------------------------------------------------------------------
// HSL / HSV / HWB
// ---------------------------------------------------------------------------

const hueOf = (r: number, g: number, b: number, max: number, delta: number) => {
  if (delta === 0) return 0
  let h: number
  if (max === r) h = ((g - b) / delta) % 6
  else if (max === g) h = (b - r) / delta + 2
  else h = (r - g) / delta + 4
  return normalizeHue(h * 60)
}

export const rgbToHsl = ({ r, g, b }: RGB): HSL => {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const delta = max - min
  const l = (max + min) / 2
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))
  return { h: hueOf(rr, gg, bb, max, delta), s: s * 100, l: l * 100 }
}

/** Follows the CSS Color 4 hsl() -> sRGB algorithm. Returns unrounded channels. */
export const hslToRgb = ({ h, s, l }: HSL): RGB => {
  const hue = normalizeHue(h)
  const sat = clamp(s, 0, 100) / 100
  const light = clamp(l, 0, 100) / 100
  const k = (n: number) => (n + hue / 30) % 12
  const a = sat * Math.min(light, 1 - light)
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 }
}

export const rgbToHsv = ({ r, g, b }: RGB): HSV => {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const delta = max - min
  return {
    h: hueOf(rr, gg, bb, max, delta),
    s: max === 0 ? 0 : (delta / max) * 100,
    v: max * 100,
  }
}

export const rgbToHwb = ({ r, g, b }: RGB): HWB => {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  return {
    h: hueOf(rr, gg, bb, max, max - min),
    w: min * 100,
    b: (1 - max) * 100,
  }
}

// ---------------------------------------------------------------------------
// OKLab / OKLCH (Björn Ottosson's matrices)
// ---------------------------------------------------------------------------

/** sRGB channel (0-255) -> linear light (0-1). */
export const toLinear = (channel: number) => {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Linear light (0-1) -> sRGB channel (0-255). */
const fromLinear = (value: number) => {
  const v = clamp(value, 0, 1)
  const c = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
  return c * 255
}

export const rgbToOklab = ({ r, g, b }: RGB): OKLab => {
  const lr = toLinear(r)
  const lg = toLinear(g)
  const lb = toLinear(b)
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  }
}

export const oklabToRgb = ({ l, a, b }: OKLab): RGB => {
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return {
    r: fromLinear(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    g: fromLinear(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    b: fromLinear(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  }
}

export const rgbToOklch = (rgb: RGB): OKLCH => {
  const { l, a, b } = rgbToOklab(rgb)
  const c = Math.hypot(a, b)
  const h = c < 1e-4 ? 0 : normalizeHue((Math.atan2(b, a) * 180) / Math.PI)
  return { l, c, h }
}

export const oklchToRgb = ({ l, c, h }: OKLCH): RGB => {
  const rad = (normalizeHue(h) * Math.PI) / 180
  return oklabToRgb({ l, a: c * Math.cos(rad), b: c * Math.sin(rad) })
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Linear interpolation in sRGB space. t = 0 returns a, t = 1 returns b. */
export const mixRgb = (a: RGB, b: RGB, t: number): RGB => ({
  r: a.r + (b.r - a.r) * t,
  g: a.g + (b.g - a.g) * t,
  b: a.b + (b.b - a.b) * t,
})

export const roundRgb = ({ r, g, b }: RGB): RGB => ({
  r: clamp(Math.round(r), 0, 255),
  g: clamp(Math.round(g), 0, 255),
  b: clamp(Math.round(b), 0, 255),
})
