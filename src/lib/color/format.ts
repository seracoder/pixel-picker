import { rgbToHex, rgbToHsl, rgbToHsv, rgbToHwb, rgbToOklch, roundTo, type RGB } from './convert'

export const COLOR_FORMATS = ['hex', 'rgb', 'hsl', 'hsv', 'hwb', 'oklch'] as const
export type ColorFormat = (typeof COLOR_FORMATS)[number]

export const FORMAT_LABELS: Record<ColorFormat, string> = {
  hex: 'HEX',
  rgb: 'RGB',
  hsl: 'HSL',
  hsv: 'HSV',
  hwb: 'HWB',
  oklch: 'OKLCH',
}

export const isColorFormat = (value: unknown): value is ColorFormat =>
  typeof value === 'string' && (COLOR_FORMATS as readonly string[]).includes(value)

/** Drops trailing zeros: 12.50 -> "12.5". */
const num = (value: number, digits = 0) => String(roundTo(value, digits))

/** Formats a color as text that can be pasted straight into CSS (HSV excepted: it has no CSS form). */
export const formatColor = (rgb: RGB, format: ColorFormat): string => {
  switch (format) {
    case 'hex':
      return rgbToHex(rgb)
    case 'rgb':
      return `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`
    case 'hsl': {
      const { h, s, l } = rgbToHsl(rgb)
      return `hsl(${num(h)}, ${num(s)}%, ${num(l)}%)`
    }
    case 'hsv': {
      const { h, s, v } = rgbToHsv(rgb)
      return `hsv(${num(h)}, ${num(s)}%, ${num(v)}%)`
    }
    case 'hwb': {
      const { h, w, b } = rgbToHwb(rgb)
      return `hwb(${num(h)} ${num(w)}% ${num(b)}%)`
    }
    case 'oklch': {
      const { l, c, h } = rgbToOklch(rgb)
      return `oklch(${num(l * 100, 1)}% ${num(c, 3)} ${num(h, 1)})`
    }
  }
}
