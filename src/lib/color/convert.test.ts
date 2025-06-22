import { describe, expect, it } from 'vitest'
import {
  hexToRgb,
  hslToRgb,
  normalizeHex,
  oklchToRgb,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  rgbToHwb,
  rgbToOklch,
  roundRgb,
} from './convert'

describe('hex <-> rgb', () => {
  it('parses 3, 4, 6 and 8 digit hex with or without #', () => {
    expect(hexToRgb('#ff8000')).toEqual({ r: 255, g: 128, b: 0 })
    expect(hexToRgb('ff8000')).toEqual({ r: 255, g: 128, b: 0 })
    expect(hexToRgb('#f80')).toEqual({ r: 255, g: 136, b: 0 })
    expect(hexToRgb('#f80c')).toEqual({ r: 255, g: 136, b: 0 })
    expect(hexToRgb('#ff800080')).toEqual({ r: 255, g: 128, b: 0 })
  })

  it('rejects things that are not hex', () => {
    expect(hexToRgb('')).toBeNull()
    expect(hexToRgb('#12')).toBeNull()
    expect(hexToRgb('#ggg')).toBeNull()
    expect(hexToRgb('#12345')).toBeNull()
  })

  it('writes lowercase, padded, clamped hex', () => {
    expect(rgbToHex({ r: 255, g: 0, b: 10 })).toBe('#ff000a')
    expect(rgbToHex({ r: 300, g: -5, b: 127.6 })).toBe('#ff0080')
  })

  it('normalises hex', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc')
    expect(normalizeHex('nope')).toBeNull()
  })
})

describe('hsl / hsv / hwb', () => {
  it('converts primaries', () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 100, l: 50 })
    expect(rgbToHsl({ r: 0, g: 0, b: 255 })).toEqual({ h: 240, s: 100, l: 50 })
    expect(rgbToHsl({ r: 128, g: 128, b: 128 }).s).toBe(0)
    expect(rgbToHsv({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 100, v: 100 })
    expect(rgbToHwb({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, w: 0, b: 0 })
  })

  it('has a lightness of 100 for white and 0 for black', () => {
    expect(rgbToHsl({ r: 255, g: 255, b: 255 }).l).toBe(100)
    expect(rgbToHsl({ r: 0, g: 0, b: 0 }).l).toBe(0)
  })

  it('round-trips every 17th color through hsl', () => {
    for (let r = 0; r < 256; r += 17) {
      for (let g = 0; g < 256; g += 17) {
        for (let b = 0; b < 256; b += 17) {
          expect(roundRgb(hslToRgb(rgbToHsl({ r, g, b })))).toEqual({ r, g, b })
        }
      }
    }
  })

  it('wraps hue', () => {
    expect(roundRgb(hslToRgb({ h: 360, s: 100, l: 50 }))).toEqual({ r: 255, g: 0, b: 0 })
    expect(roundRgb(hslToRgb({ h: -120, s: 100, l: 50 }))).toEqual({ r: 0, g: 0, b: 255 })
  })
})

describe('oklch', () => {
  it('matches reference values for red', () => {
    const { l, c, h } = rgbToOklch({ r: 255, g: 0, b: 0 })
    expect(l).toBeCloseTo(0.628, 3)
    expect(c).toBeCloseTo(0.2577, 3)
    expect(h).toBeCloseTo(29.23, 1)
  })

  it('has full lightness and no chroma for white', () => {
    const { l, c } = rgbToOklch({ r: 255, g: 255, b: 255 })
    expect(l).toBeCloseTo(1, 3)
    expect(c).toBeLessThan(0.001)
  })

  it('round-trips colors', () => {
    for (const rgb of [
      { r: 12, g: 200, b: 99 },
      { r: 240, g: 30, b: 180 },
      { r: 22, g: 29, b: 46 },
      { r: 128, g: 128, b: 128 },
    ]) {
      expect(roundRgb(oklchToRgb(rgbToOklch(rgb)))).toEqual(rgb)
    }
  })
})
