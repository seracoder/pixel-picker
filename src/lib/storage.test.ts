import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  MAX_RECENT,
  addRecentColor,
  getRecentColors,
  getSettings,
  getValue,
  recordPick,
  removeRecentColor,
  sanitizeColors,
  sanitizePalettes,
  sanitizeSettings,
  setValue,
} from './storage'

beforeEach(() => localStorage.clear())

describe('recent colors', () => {
  it('puts the newest first and removes duplicates', async () => {
    await addRecentColor('#111111')
    await addRecentColor('#222222')
    await addRecentColor('#111111')
    expect(await getRecentColors()).toEqual(['#111111', '#222222'])
  })

  it('normalises input and ignores junk', async () => {
    await addRecentColor('#ABC')
    await addRecentColor('nope')
    expect(await getRecentColors()).toEqual(['#aabbcc'])
  })

  it('keeps only the most recent MAX_RECENT', async () => {
    for (let i = 0; i < MAX_RECENT + 5; i++) {
      await addRecentColor('#' + i.toString(16).padStart(6, '0'))
    }
    const recent = await getRecentColors()
    expect(recent).toHaveLength(MAX_RECENT)
    expect(recent[0]).toBe('#' + (MAX_RECENT + 4).toString(16).padStart(6, '0'))
  })

  it('removes one color', async () => {
    await addRecentColor('#111111')
    await addRecentColor('#222222')
    expect(await removeRecentColor('#111111')).toEqual(['#222222'])
  })
})

describe('recordPick', () => {
  it('saves the color as current and as most recent', async () => {
    expect(await recordPick('#ABCDEF')).toBe('#abcdef')
    expect(await getValue('currentColor', '')).toBe('#abcdef')
    expect(await getRecentColors()).toEqual(['#abcdef'])
  })

  it('rejects invalid colors without touching storage', async () => {
    expect(await recordPick('banana')).toBeNull()
    expect(await getRecentColors()).toEqual([])
  })
})

describe('sanitizing stored data', () => {
  it('falls back to defaults for missing or corrupt settings', () => {
    expect(sanitizeSettings(undefined)).toEqual(DEFAULT_SETTINGS)
    expect(sanitizeSettings({ theme: 'neon', defaultFormat: 'cmyk', autoCopy: 'yes' })).toEqual(
      DEFAULT_SETTINGS,
    )
    expect(sanitizeSettings({ theme: 'dark', defaultFormat: 'oklch', autoCopy: true })).toEqual({
      theme: 'dark',
      defaultFormat: 'oklch',
      autoCopy: true,
    })
  })

  it('drops invalid colors and palettes', () => {
    expect(sanitizeColors(['#fff', 5, null, 'nope', '#123456'])).toEqual(['#ffffff', '#123456'])
    expect(sanitizeColors('nope')).toEqual([])
    expect(
      sanitizePalettes([
        { id: 'a', name: 'Good', colors: ['#fff'], createdAt: 1 },
        { id: 'b', name: 'Empty', colors: [] },
        { name: 'No id', colors: ['#fff'] },
        'junk',
      ]),
    ).toEqual([{ id: 'a', name: 'Good', colors: ['#ffffff'], createdAt: 1 }])
  })

  it('reads settings through storage with defaults', async () => {
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS)
    await setValue('settings', { ...DEFAULT_SETTINGS, theme: 'dark' })
    expect((await getSettings()).theme).toBe('dark')
  })
})
