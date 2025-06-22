import { describe, expect, it } from 'vitest'
import { hexToRgb, rgbToHsl } from './convert'
import { generateHarmonies, randomColor } from './harmony'

const base = hexToRgb('#3b82f6')!

describe('generateHarmonies', () => {
  const harmonies = generateHarmonies(base)
  const get = (id: string) => harmonies.find((h) => h.id === id)!

  it('returns every harmony with valid hex colors', () => {
    expect(harmonies.map((h) => h.id)).toEqual([
      'monochromatic',
      'analogous',
      'complementary',
      'split-complementary',
      'triadic',
      'tetradic',
      'shades',
      'tints',
    ])
    for (const h of harmonies) {
      expect(h.colors.length).toBeGreaterThanOrEqual(4)
      for (const c of h.colors) expect(c).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('keeps the exact picked color in every palette', () => {
    for (const h of harmonies) expect(h.colors).toContain('#3b82f6')
  })

  it('puts the complement 180 degrees away', () => {
    const baseHue = rgbToHsl(base).h
    const complement = rgbToHsl(hexToRgb(get('complementary').colors[2])!).h
    expect(Math.abs(((((complement - baseHue) % 360) + 360) % 360) - 180)).toBeLessThan(2)
  })

  it('spaces triadic hues 120 degrees apart', () => {
    const [, second, third] = get('triadic').colors.map((c) => rgbToHsl(hexToRgb(c)!).h)
    const baseHue = rgbToHsl(base).h
    expect(Math.abs(((second - baseHue + 360) % 360) - 120)).toBeLessThan(2)
    expect(Math.abs(((third - baseHue + 360) % 360) - 240)).toBeLessThan(2)
  })

  it('makes shades darker and tints lighter', () => {
    const lightness = (c: string) => rgbToHsl(hexToRgb(c)!).l
    const shades = get('shades').colors.map(lightness)
    const tints = get('tints').colors.map(lightness)
    expect([...shades].sort((a, b) => b - a)).toEqual(shades)
    expect([...tints].sort((a, b) => a - b)).toEqual(tints)
  })

  it('copes with pure black, white and gray', () => {
    for (const rgb of [
      { r: 0, g: 0, b: 0 },
      { r: 255, g: 255, b: 255 },
      { r: 128, g: 128, b: 128 },
    ]) {
      for (const h of generateHarmonies(rgb)) {
        for (const c of h.colors) expect(c).toMatch(/^#[0-9a-f]{6}$/)
      }
    }
  })
})

describe('randomColor', () => {
  it('is deterministic for a given random source and always valid', () => {
    expect(randomColor(() => 0.5)).toBe(randomColor(() => 0.5))
    expect(randomColor()).toMatch(/^#[0-9a-f]{6}$/)
  })
})
