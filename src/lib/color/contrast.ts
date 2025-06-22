import { BLACK, WHITE, mixRgb, roundRgb, toLinear, type RGB } from './convert'

/** WCAG 2.x relative luminance. */
export const relativeLuminance = ({ r, g, b }: RGB) =>
  0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)

/** WCAG 2.x contrast ratio, from 1 (identical) to 21 (black on white). */
export const contrastRatio = (a: RGB, b: RGB): number => {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export interface WcagResult {
  ratio: number
  aaNormal: boolean
  aaaNormal: boolean
  aaLarge: boolean
  aaaLarge: boolean
  ui: boolean
}

/** Compares against the raw ratio (never a rounded one) so 4.499 can't sneak through as 4.5. */
export const wcag = (ratio: number): WcagResult => ({
  ratio,
  aaNormal: ratio >= 4.5,
  aaaNormal: ratio >= 7,
  aaLarge: ratio >= 3,
  aaaLarge: ratio >= 4.5,
  ui: ratio >= 3,
})

/** Black or white, whichever reads better on the given background. */
export const readableTextColor = (background: RGB): RGB =>
  contrastRatio(background, BLACK) >= contrastRatio(background, WHITE) ? BLACK : WHITE

/**
 * Finds the smallest change to `foreground` (blending it toward black or white)
 * that reaches the target ratio against `background`. Returns the original color
 * when it already passes, or null when neither direction can reach the target.
 */
export const suggestForeground = (foreground: RGB, background: RGB, target = 4.5): RGB | null => {
  if (contrastRatio(foreground, background) >= target) return foreground

  let best: { t: number; color: RGB } | null = null
  for (const extreme of [BLACK, WHITE]) {
    for (let step = 1; step <= 100; step++) {
      const t = step / 100
      const candidate = roundRgb(mixRgb(foreground, extreme, t))
      if (contrastRatio(candidate, background) >= target) {
        if (!best || t < best.t) best = { t, color: candidate }
        break
      }
    }
  }
  return best ? best.color : null
}
