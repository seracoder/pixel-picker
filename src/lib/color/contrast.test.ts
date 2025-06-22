import { describe, expect, it } from 'vitest'
import { BLACK, WHITE } from './convert'
import { contrastRatio, readableTextColor, suggestForeground, wcag } from './contrast'

describe('contrast', () => {
  it('matches the WCAG reference points', () => {
    expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21, 5)
    expect(contrastRatio(WHITE, WHITE)).toBe(1)
    // #767676 on white is the classic "just passes AA" gray (4.54:1)
    expect(contrastRatio({ r: 0x76, g: 0x76, b: 0x76 }, WHITE)).toBeCloseTo(4.54, 2)
    expect(contrastRatio({ r: 0x77, g: 0x77, b: 0x77 }, WHITE)).toBeCloseTo(4.48, 2)
  })

  it('is symmetric', () => {
    const a = { r: 30, g: 144, b: 255 }
    expect(contrastRatio(a, WHITE)).toBeCloseTo(contrastRatio(WHITE, a), 10)
  })

  it('applies the AA / AAA thresholds to the raw ratio', () => {
    expect(wcag(4.5)).toMatchObject({ aaNormal: true, aaaNormal: false, aaLarge: true })
    expect(wcag(4.499).aaNormal).toBe(false)
    expect(wcag(7)).toMatchObject({ aaaNormal: true, aaaLarge: true })
    expect(wcag(3)).toMatchObject({ aaLarge: true, ui: true, aaNormal: false })
    expect(wcag(2.9).ui).toBe(false)
  })

  it('picks readable text for a background', () => {
    expect(readableTextColor(WHITE)).toEqual(BLACK)
    expect(readableTextColor({ r: 22, g: 29, b: 46 })).toEqual(WHITE)
  })

  it('suggests the smallest passing change', () => {
    const lightGray = { r: 0x99, g: 0x99, b: 0x99 }
    const fixed = suggestForeground(lightGray, WHITE, 4.5)!
    expect(contrastRatio(fixed, WHITE)).toBeGreaterThanOrEqual(4.5)
    // Stays a gray, only darker
    expect(fixed.r).toBeLessThan(0x99)
    expect(fixed.r).toBeGreaterThan(0x60)
  })

  it('returns the original when it already passes, null when impossible', () => {
    expect(suggestForeground(BLACK, WHITE)).toEqual(BLACK)
    // Mid-gray background cannot reach 7:1 with black or white text
    expect(suggestForeground({ r: 120, g: 120, b: 120 }, { r: 128, g: 128, b: 128 }, 7)).toBeNull()
  })
})
