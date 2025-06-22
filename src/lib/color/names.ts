import { CSS_COLORS } from './css-colors'
import { hexToRgb, rgbToHex, rgbToOklab, type OKLab, type RGB } from './convert'

export { CSS_COLORS }

export interface ColorName {
  name: string
  hex: string
  /** True when the color is exactly the named CSS color. */
  exact: boolean
}

interface Candidate {
  name: string
  hex: string
  lab: OKLab
}

let candidates: Candidate[] | null = null

const load = (): Candidate[] => {
  if (!candidates) {
    candidates = Object.entries(CSS_COLORS).map(([name, hex]) => ({
      name,
      hex,
      lab: rgbToOklab(hexToRgb(hex)!),
    }))
  }
  return candidates
}

/** Finds the closest CSS named color, measured in the perceptual OKLab space. */
export const nearestColorName = (rgb: RGB): ColorName => {
  const target = rgbToOklab(rgb)
  let best = load()[0]
  let bestDistance = Infinity
  for (const candidate of load()) {
    const dl = candidate.lab.l - target.l
    const da = candidate.lab.a - target.a
    const db = candidate.lab.b - target.b
    const distance = dl * dl + da * da + db * db
    // Strict "<" keeps the first (preferred) spelling when two names share a color.
    if (distance < bestDistance) {
      bestDistance = distance
      best = candidate
    }
  }
  return { name: best.name, hex: best.hex, exact: best.hex === rgbToHex(rgb) }
}
