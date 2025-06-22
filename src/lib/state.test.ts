import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from './state.svelte'
import { DEFAULT_COLOR, DEFAULT_SETTINGS, getValue, setValue } from './storage'

beforeEach(async () => {
  localStorage.clear()
  app.current = DEFAULT_COLOR
  app.recent = []
  app.saved = []
  app.settings = { ...DEFAULT_SETTINGS }
})

describe('AppState', () => {
  it('restores the last picked color instead of resetting to the default', async () => {
    await setValue('currentColor', '#abcdef')
    await setValue('recentColors', ['#abcdef', '#111111'])
    const stop = await app.init()
    expect(app.current).toBe('#abcdef')
    expect(app.recent).toEqual(['#abcdef', '#111111'])
    stop()
  })

  it('derives rgb from the current color', () => {
    app.select('#ff8000')
    expect(app.rgb).toEqual({ r: 255, g: 128, b: 0 })
  })

  it('persists selection and ignores invalid colors', async () => {
    app.select('#123456')
    app.select('not a color')
    expect(app.current).toBe('#123456')
    expect(await getValue('currentColor', '')).toBe('#123456')
  })

  it('adopts a color into the history', async () => {
    await app.adopt('#ff6347')
    expect(app.current).toBe('#ff6347')
    expect(app.recent[0]).toBe('#ff6347')
  })

  it('saves, lists and deletes palettes', async () => {
    app.savePalette('Test', ['#111111', '#222222'])
    expect(app.saved).toHaveLength(1)
    expect(app.saved[0]).toMatchObject({ name: 'Test', colors: ['#111111', '#222222'] })
    expect(await getValue('savedPalettes', [])).toHaveLength(1)
    app.deletePalette(app.saved[0].id)
    expect(app.saved).toHaveLength(0)
    expect(await getValue('savedPalettes', [])).toHaveLength(0)
  })

  it('validates settings updates', () => {
    app.updateSettings({ theme: 'dark', defaultFormat: 'hsl' })
    expect(app.settings).toMatchObject({ theme: 'dark', defaultFormat: 'hsl' })
    // @ts-expect-error deliberately invalid
    app.updateSettings({ defaultFormat: 'cmyk' })
    expect(app.settings.defaultFormat).toBe(DEFAULT_SETTINGS.defaultFormat)
  })

  it('copies colors in the chosen format and announces it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    app.copyColor('#ff0000', 'hsl')
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith('hsl(0, 100%, 50%)'))
    await vi.waitFor(() => expect(app.toast?.message).toContain('hsl(0, 100%, 50%)'))
  })

  it('reports a clipboard failure instead of throwing', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    })
    await app.copy('x')
    expect(app.toast?.message).toMatch(/couldn’t copy/i)
  })
})
