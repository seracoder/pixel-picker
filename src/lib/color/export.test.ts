import { describe, expect, it } from 'vitest'
import { EXPORT_FORMATS, exportPalette, slugify } from './export'

const colors = ['#112233', '#445566']

describe('exportPalette', () => {
  it('slugifies names', () => {
    expect(slugify('Split complementary')).toBe('split-complementary')
    expect(slugify('  Ünï!! cøde ')).toBe('n-c-de')
    expect(slugify('***')).toBe('palette')
  })

  it('exports CSS variables', () => {
    expect(exportPalette('Ocean', colors, 'css')).toBe(
      ':root {\n  --ocean-1: #112233;\n  --ocean-2: #445566;\n}',
    )
  })

  it('exports SCSS variables', () => {
    expect(exportPalette('Ocean', colors, 'scss')).toBe('$ocean-1: #112233;\n$ocean-2: #445566;')
  })

  it('exports a Tailwind v4 @theme block', () => {
    expect(exportPalette('Ocean', colors, 'tailwind4')).toBe(
      '@theme {\n  --color-ocean-1: #112233;\n  --color-ocean-2: #445566;\n}',
    )
  })

  it('exports a Tailwind v3 config', () => {
    const out = exportPalette('Ocean', colors, 'tailwind3')
    expect(out).toContain("'ocean': {")
    expect(out).toContain("1: '#112233',")
    expect(out.startsWith('module.exports = {')).toBe(true)
  })

  it('exports JSON and a plain list', () => {
    expect(JSON.parse(exportPalette('Ocean', colors, 'json'))).toEqual({ name: 'Ocean', colors })
    expect(exportPalette('Ocean', colors, 'list')).toBe('#112233, #445566')
  })

  it('handles every advertised format', () => {
    for (const { id } of EXPORT_FORMATS) {
      expect(exportPalette('x', colors, id).length).toBeGreaterThan(0)
    }
  })
})
