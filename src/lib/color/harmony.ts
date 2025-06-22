import {
  BLACK,
  WHITE,
  clamp,
  hslToRgb,
  mixRgb,
  rgbToHex,
  rgbToHsl,
  type HSL,
  type RGB,
} from './convert'

export type HarmonyId =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'split-complementary'
  | 'triadic'
  | 'tetradic'
  | 'shades'
  | 'tints'

export interface Harmony {
  id: HarmonyId
  name: string
  colors: string[]
}

interface Tweak {
  /** Hue rotation in degrees. */
  dh?: number
  /** Saturation multiplier. */
  sMul?: number
  /** Lightness offset in percentage points. */
  dl?: number
}

const vary = (base: HSL, { dh = 0, sMul = 1, dl = 0 }: Tweak = {}): string =>
  rgbToHex(
    hslToRgb({
      h: base.h + dh,
      s: clamp(base.s * sMul, 0, 100),
      l: clamp(base.l + dl, 6, 94),
    }),
  )

const mixSteps = (base: RGB, toward: RGB, steps: number[]) =>
  steps.map((t) => rgbToHex(mixRgb(base, toward, t)))

/**
 * Builds colour-theory palettes around a base color. The base color itself is
 * always included, byte-for-byte, so a palette never "loses" what was picked.
 */
export const generateHarmonies = (base: RGB): Harmony[] => {
  const hsl = rgbToHsl(base)
  const hex = rgbToHex(base)

  return [
    {
      id: 'monochromatic',
      name: 'Monochromatic',
      colors: [
        vary(hsl, { dl: -30 }),
        vary(hsl, { dl: -15 }),
        hex,
        vary(hsl, { dl: 15 }),
        vary(hsl, { dl: 30 }),
      ],
    },
    {
      id: 'analogous',
      name: 'Analogous',
      colors: [
        vary(hsl, { dh: -60 }),
        vary(hsl, { dh: -30 }),
        hex,
        vary(hsl, { dh: 30 }),
        vary(hsl, { dh: 60 }),
      ],
    },
    {
      id: 'complementary',
      name: 'Complementary',
      colors: [
        hex,
        vary(hsl, { sMul: 0.6, dl: 22 }),
        vary(hsl, { dh: 180 }),
        vary(hsl, { dh: 180, sMul: 0.6, dl: 22 }),
        vary(hsl, { dl: -25 }),
      ],
    },
    {
      id: 'split-complementary',
      name: 'Split complementary',
      colors: [
        hex,
        vary(hsl, { dh: 150 }),
        vary(hsl, { dh: 210 }),
        vary(hsl, { sMul: 0.6, dl: 22 }),
        vary(hsl, { dl: -25 }),
      ],
    },
    {
      id: 'triadic',
      name: 'Triadic',
      colors: [
        hex,
        vary(hsl, { dh: 120 }),
        vary(hsl, { dh: 240 }),
        vary(hsl, { sMul: 0.6, dl: 22 }),
        vary(hsl, { dh: 120, sMul: 0.6, dl: 22 }),
      ],
    },
    {
      id: 'tetradic',
      name: 'Tetradic',
      colors: [hex, vary(hsl, { dh: 90 }), vary(hsl, { dh: 180 }), vary(hsl, { dh: 270 })],
    },
    {
      id: 'shades',
      name: 'Shades',
      colors: [hex, ...mixSteps(base, BLACK, [0.2, 0.4, 0.6, 0.8])],
    },
    {
      id: 'tints',
      name: 'Tints',
      colors: [hex, ...mixSteps(base, WHITE, [0.2, 0.4, 0.6, 0.8])],
    },
  ]
}

/** A pleasant random color: mid-to-high saturation, mid lightness. */
export const randomColor = (random: () => number = Math.random): string =>
  rgbToHex(
    hslToRgb({
      h: Math.floor(random() * 360),
      s: 55 + Math.floor(random() * 40),
      l: 35 + Math.floor(random() * 30),
    }),
  )
