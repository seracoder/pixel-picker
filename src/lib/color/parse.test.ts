import { describe, expect, it } from 'vitest'
import { parseColor } from './parse'

describe('parseColor', () => {
  it('parses hex in any common shape', () => {
    expect(parseColor('#1e90ff')).toEqual({ r: 30, g: 144, b: 255 })
    expect(parseColor('  1E90FF ')).toEqual({ r: 30, g: 144, b: 255 })
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255 })
  })

  it('parses CSS names, case-insensitively', () => {
    expect(parseColor('tomato')).toEqual({ r: 255, g: 99, b: 71 })
    expect(parseColor('RebeccaPurple')).toEqual({ r: 102, g: 51, b: 153 })
  })

  it('parses rgb() in comma, space and percent syntax', () => {
    const expected = { r: 10, g: 20, b: 30 }
    expect(parseColor('rgb(10, 20, 30)')).toEqual(expected)
    expect(parseColor('rgb(10 20 30)')).toEqual(expected)
    expect(parseColor('rgba(10, 20, 30, 0.5)')).toEqual(expected)
    expect(parseColor('rgb(10 20 30 / 50%)')).toEqual(expected)
    expect(parseColor('rgb(100%, 0%, 0%)')).toEqual({ r: 255, g: 0, b: 0 })
  })

  it('parses hsl()', () => {
    expect(parseColor('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0 })
    expect(parseColor('hsl(120deg 100% 25%)')).toEqual({ r: 0, g: 128, b: 0 })
  })

  it('parses oklch()', () => {
    expect(parseColor('oklch(62.8% 0.2577 29.23)')).toEqual({ r: 255, g: 0, b: 0 })
    expect(parseColor('oklch(1 0 0)')).toEqual({ r: 255, g: 255, b: 255 })
  })

  it('returns null for anything else', () => {
    for (const bad of ['', 'not a color', 'rgb(1, 2)', 'rgb(a, b, c)', 'hsl()', '#12']) {
      expect(parseColor(bad)).toBeNull()
    }
  })
})
