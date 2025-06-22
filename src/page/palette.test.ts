import { afterEach, describe, expect, it } from 'vitest'
import { extractPagePalette, type PagePaletteResult } from './palette'

const injected = () => (0, eval)(`(${extractPagePalette.toString()})`) as () => PagePaletteResult

afterEach(() => {
  document.body.innerHTML = ''
})

describe('extractPagePalette (as injected)', () => {
  it('finds background, text and border colors', () => {
    document.body.innerHTML = `
      <div style="background:#ff0000;color:#ffffff">Hello there, this is some text</div>
      <p style="color:#0000ff">Blue words</p>
      <section style="border:2px solid #00ff00">Boxed</section>`
    const { colors, scanned } = injected()()
    const hexes = colors.map((c) => c.hex)
    expect(scanned).toBeGreaterThan(3)
    expect(hexes).toEqual(expect.arrayContaining(['#ff0000', '#ffffff', '#0000ff', '#00ff00']))
  })

  it('includes the page background set on <body> (regression)', () => {
    document.body.style.background = '#fdf6e3'
    document.body.innerHTML = '<p>text</p>'
    const hexes = injected()().colors.map((c) => c.hex)
    document.body.style.background = ''
    expect(hexes).toContain('#fdf6e3')
  })

  it('ranks colors by prominence and merges repeats', () => {
    document.body.innerHTML =
      '<p style="color:#123456">one</p><p style="color:#123456">two</p><p style="color:#123456">three</p>' +
      '<p style="color:#abcdef">once</p>'
    const { colors } = injected()()
    const first = colors.find((c) => c.hex === '#123456')!
    const second = colors.find((c) => c.hex === '#abcdef')!
    expect(first.score).toBeGreaterThan(second.score)
    expect(colors.filter((c) => c.hex === '#123456')).toHaveLength(1)
    const scores = colors.map((c) => c.score)
    expect([...scores].sort((a, b) => b - a)).toEqual(scores)
  })

  it('ignores transparent backgrounds and scripts', () => {
    document.body.innerHTML =
      '<div style="background:transparent">   </div><script>var a=1</script>'
    const hexes = injected()().colors.map((c) => c.hex)
    expect(hexes).not.toContain('#000000')
  })

  it('caps the number of colors', () => {
    document.body.innerHTML = Array.from(
      { length: 60 },
      (_, i) => `<p style="color:rgb(${i * 4}, ${255 - i * 4}, 7)">x${i}</p>`,
    ).join('')
    expect(injected()().colors.length).toBeLessThanOrEqual(24)
  })
})
