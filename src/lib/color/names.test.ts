import { describe, expect, it } from 'vitest'
import { CSS_COLORS, nearestColorName } from './names'

describe('nearestColorName', () => {
  it('has the full CSS color list', () => {
    expect(Object.keys(CSS_COLORS)).toHaveLength(148)
  })

  it('recognises exact matches', () => {
    expect(nearestColorName({ r: 255, g: 0, b: 0 })).toMatchObject({ name: 'red', exact: true })
    expect(nearestColorName({ r: 102, g: 51, b: 153 })).toMatchObject({ name: 'rebeccapurple' })
  })

  it('finds the closest name for near misses', () => {
    expect(nearestColorName({ r: 254, g: 1, b: 1 })).toMatchObject({ name: 'red', exact: false })
    expect(nearestColorName({ r: 30, g: 143, b: 254 }).name).toBe('dodgerblue')
  })

  it('prefers the common spelling for aliased colors', () => {
    expect(nearestColorName({ r: 128, g: 128, b: 128 }).name).toBe('gray')
    expect(nearestColorName({ r: 0, g: 255, b: 255 }).name).toBe('cyan')
    expect(nearestColorName({ r: 255, g: 0, b: 255 }).name).toBe('magenta')
  })
})
