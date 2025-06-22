import { describe, expect, it } from 'vitest'
import { COLOR_FORMATS, formatColor, isColorFormat } from './format'

const red = { r: 255, g: 0, b: 0 }
const slate = { r: 22, g: 29, b: 46 }

describe('formatColor', () => {
  it('formats every format as pasteable text', () => {
    expect(formatColor(red, 'hex')).toBe('#ff0000')
    expect(formatColor(red, 'rgb')).toBe('rgb(255, 0, 0)')
    expect(formatColor(red, 'hsl')).toBe('hsl(0, 100%, 50%)')
    expect(formatColor(red, 'hsv')).toBe('hsv(0, 100%, 100%)')
    expect(formatColor(red, 'hwb')).toBe('hwb(0 0% 0%)')
    expect(formatColor(red, 'oklch')).toBe('oklch(62.8% 0.258 29.2)')
  })

  it('always wraps hsl in hsl() (regression: it used to copy bare numbers)', () => {
    expect(formatColor(slate, 'hsl')).toMatch(/^hsl\(\d+, \d+%, \d+%\)$/)
  })

  it('has a label-able list of formats', () => {
    expect(COLOR_FORMATS).toHaveLength(6)
    expect(isColorFormat('oklch')).toBe(true)
    expect(isColorFormat('cmyk')).toBe(false)
  })
})
