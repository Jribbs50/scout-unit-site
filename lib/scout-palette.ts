import type { CSSProperties } from 'react'
import { DEFAULT_ACCENT_COLOR } from '@/lib/site-defaults'

export const SCOUT_SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'] as const

export type ScoutShade = (typeof SCOUT_SHADES)[number]
export type ScoutPalette = Record<ScoutShade, string>

/** Space-separated RGB channels matching the current Tailwind scout scale. */
export const DEFAULT_SCOUT_PALETTE: ScoutPalette = {
  '50': '240 253 244',
  '100': '220 252 231',
  '200': '187 247 208',
  '300': '134 239 172',
  '400': '74 222 128',
  '500': '34 197 94',
  '600': '22 163 74',
  '700': '21 128 61',
  '800': '22 101 52',
  '900': '20 83 45',
}

type Rgb = [number, number, number]

function hexToRgb(hex: string): Rgb | null {
  const match = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim())
  if (!match) return null
  const value = parseInt(match[1], 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function mix(base: Rgb, target: Rgb, amount: number): string {
  const channel = (index: number) =>
    Math.round(base[index] * (1 - amount) + target[index] * amount)
  return `${channel(0)} ${channel(1)} ${channel(2)}`
}

/** Exact current green for #16a34a. Other accents get a tint scale with 600 as the chosen color. */
export function scoutPalette(accentHex: string): ScoutPalette {
  const normalized = accentHex.trim().toLowerCase()
  if (normalized === DEFAULT_ACCENT_COLOR || normalized === DEFAULT_ACCENT_COLOR.slice(1)) {
    return DEFAULT_SCOUT_PALETTE
  }
  const rgb = hexToRgb(accentHex)
  if (!rgb) return DEFAULT_SCOUT_PALETTE
  const white: Rgb = [255, 255, 255]
  const black: Rgb = [0, 0, 0]
  return {
    '50': mix(rgb, white, 0.92),
    '100': mix(rgb, white, 0.84),
    '200': mix(rgb, white, 0.68),
    '300': mix(rgb, white, 0.48),
    '400': mix(rgb, white, 0.28),
    '500': mix(rgb, white, 0.14),
    '600': `${rgb[0]} ${rgb[1]} ${rgb[2]}`,
    '700': mix(rgb, black, 0.18),
    '800': mix(rgb, black, 0.36),
    '900': mix(rgb, black, 0.52),
  }
}

export function scoutPaletteStyle(accentHex: string): CSSProperties {
  const palette = scoutPalette(accentHex)
  const style: Record<string, string> = {}
  for (const shade of SCOUT_SHADES) {
    style[`--scout-${shade}`] = palette[shade]
  }
  return style as CSSProperties
}
