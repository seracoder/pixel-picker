export interface PagePaletteEntry {
  hex: string
  score: number
}

export interface PagePaletteResult {
  colors: PagePaletteEntry[]
  scanned: number
}

/**
 * Collects the colors a page actually uses, ranked by how prominent they are.
 *
 * Injected with `chrome.scripting.executeScript({ func: extractPagePalette })`, so like
 * the injected functions in picker.ts it must be fully self-contained.
 *
 * Scoring: large backgrounds count for more than small ones, text colors count once per
 * element with text, borders and SVG strokes count half. Fully transparent and mostly
 * transparent colors are ignored.
 */
export function extractPagePalette(): PagePaletteResult {
  const MAX_ELEMENTS = 6000
  const MAX_COLORS = 24
  const SKIP = new Set(['SCRIPT', 'STYLE', 'HEAD', 'META', 'LINK', 'TITLE', 'NOSCRIPT', 'TEMPLATE'])
  const LEGACY =
    /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)(?:[\s,/]+(\d*\.?\d+)(%?))?\s*\)$/
  const MODERN = /^(color|oklch|oklab|lab|lch|hwb|hsla?|color-mix)\(/

  type Rgba = [number, number, number, number]
  const cache = new Map<string, Rgba | null>()
  let ctx: CanvasRenderingContext2D | null | undefined

  // getComputedStyle returns rgb()/rgba() for most colors; newer syntaxes (oklch, color(), ...)
  // are normalised to sRGB by drawing them on a 1x1 canvas.
  const parse = (value: string): Rgba | null => {
    const cached = cache.get(value)
    if (cached !== undefined) return cached
    let result: Rgba | null = null
    const legacy = LEGACY.exec(value)
    if (legacy) {
      let alpha = 1
      if (legacy[4] !== undefined) alpha = legacy[5] ? Number(legacy[4]) / 100 : Number(legacy[4])
      result = [
        Math.round(Number(legacy[1])),
        Math.round(Number(legacy[2])),
        Math.round(Number(legacy[3])),
        alpha,
      ]
    } else if (MODERN.test(value)) {
      if (ctx === undefined) {
        const canvas = document.createElement('canvas')
        canvas.width = 1
        canvas.height = 1
        ctx = canvas.getContext('2d', { willReadFrequently: true })
      }
      if (ctx) {
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = '#000'
        ctx.fillStyle = value
        ctx.fillRect(0, 0, 1, 1)
        const d = ctx.getImageData(0, 0, 1, 1).data
        result = [d[0], d[1], d[2], d[3] / 255]
      }
    }
    cache.set(value, result)
    return result
  }

  const scores = new Map<string, number>()
  const add = (value: string, weight: number) => {
    const rgba = parse(value)
    if (!rgba || rgba[3] < 0.5) return
    const hex =
      '#' +
      [rgba[0], rgba[1], rgba[2]]
        .map((n) => Math.min(255, Math.max(0, n)).toString(16).padStart(2, '0'))
        .join('')
    scores.set(hex, (scores.get(hex) ?? 0) + weight)
  }

  const textLength = (el: Element) => {
    let length = 0
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType === 3) length += (node.textContent ?? '').trim().length
    }
    return length
  }

  const viewportArea = Math.max(window.innerWidth * window.innerHeight, 1)
  // <html> and <body> are listed explicitly: a page background is usually set on <body>, which
  // querySelectorAll('*') on its own would skip.
  const elements: Element[] = [
    document.documentElement,
    ...(document.body ? [document.body] : []),
    ...Array.from(document.body?.querySelectorAll('*') ?? []),
  ]
  let scanned = 0

  for (const el of elements) {
    if (scanned >= MAX_ELEMENTS) break
    if (SKIP.has(el.tagName)) continue
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) continue
    scanned++

    const style = getComputedStyle(el)

    const background = style.backgroundColor
    if (background && background !== 'rgba(0, 0, 0, 0)' && background !== 'transparent') {
      const rect = el.getBoundingClientRect()
      const share = Math.min((rect.width * rect.height) / viewportArea, 1)
      add(background, 1 + share * 20)
    }

    const length = textLength(el)
    if (length > 0) add(style.color, 1 + Math.min(length / 80, 4))

    if (style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0) {
      add(style.borderTopColor, 0.5)
    }

    if (el instanceof SVGElement) {
      if (style.fill && style.fill !== 'none') add(style.fill, 1)
      if (style.stroke && style.stroke !== 'none') add(style.stroke, 0.5)
    }
  }

  const colors = [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_COLORS)
    .map(([hex, score]) => ({ hex, score: Math.round(score * 10) / 10 }))

  return { colors, scanned }
}
