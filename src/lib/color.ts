/** Mixes two `#rrggbb` colours: 0 gives the first, 1 the second. */
export function mixHex(from: string, to: string, share: number) {
  const channels = [1, 3, 5].map((start) => {
    const [a, b] = [from, to].map((hex) => parseInt(hex.slice(start, start + 2), 16)) as [
      number,
      number,
    ]
    return Math.round(a + (b - a) * share)
      .toString(16)
      .padStart(2, '0')
  })
  return `#${channels.join('')}`
}

/** A move this large, or larger, gets the strongest colour. */
export const HEAT_LIMIT = 0.02
/** Keeps the tile dark or light enough for its label. */
const STRONGEST = 0.4

/** Tile colour for a price move given as a ratio, stronger for bigger moves. */
export function heatColour(ratio: number, colours: { up: string; down: string; flat: string }) {
  const strength = Math.min(Math.abs(ratio) / HEAT_LIMIT, 1) * STRONGEST
  return mixHex(colours.flat, ratio > 0 ? colours.up : colours.down, strength)
}
