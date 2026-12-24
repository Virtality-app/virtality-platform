// PROTOTYPE: throwaway. Shapes as a hand would draw them: never quite closed,
// never quite straight. The same every time, so nothing jitters.
import type { Box, Place } from './types'

type Point = { x: number; y: number }

const at = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`

/** How far the loop goes outside what it is drawn around. */
const reach = (size: number) => size / 2 + Math.min(13 + size * 0.03, 20)

/** A loop around a box, a little past where it began. */
export function loop(box: Box) {
  const cx = box.left + box.width / 2
  const cy = box.top + box.height / 2
  // Rounder around small things, hugging wide ones.
  const round = box.width > 300 ? 0.5 : 0.7
  const points = Array.from({ length: 97 }, (_, i) => {
    const t = i / 96
    const angle = -2.3 + t * Math.PI * 2 * 1.07
    const grow = 0.975 + t * 0.06 + Math.sin(angle * 2 + 0.6) * 0.012
    const side = (v: number) => Math.sign(v) * Math.abs(v) ** round
    const lean = Math.cos(angle) * -3
    return {
      x: cx + side(Math.cos(angle)) * reach(box.width) * grow,
      y: cy + side(Math.sin(angle)) * reach(box.height) * grow + lean,
    }
  })
  return `M${points.map(at).join('L')}`
}

/** A bent arrow, and its head as a second stroke. */
export function arrow(from: Point, bend: Point, to: Point) {
  const mid = {
    x: bend.x + (from.x - bend.x) * 0.3,
    y: bend.y + (from.y - bend.y) * 0.3,
  }
  const angle = Math.atan2(to.y - bend.y, to.x - bend.x)
  const barb = (turn: number) => ({
    x: to.x - Math.cos(angle + turn) * 16,
    y: to.y - Math.sin(angle + turn) * 16,
  })
  return {
    line: `M${at(from)}C${at(mid)} ${at(bend)} ${at(to)}`,
    head: `M${at(barb(0.62))}L${at(to)}L${at(barb(-0.5))}`,
  }
}

/** A line under a word. */
export function underline({ left, top, width, height }: Box) {
  const y = top + height
  return `M${left} ${y + 2}C${left + width * 0.3} ${y - 3} ${left + width * 0.65} ${y - 2} ${left + width} ${y + 1}`
}

/** Where the words go, and the arrow from them to the loop. */
export function layout(place: Place, box: Box, sentence: Box | null) {
  const screen = window.innerWidth
  const cx = box.left + box.width / 2
  const cy = box.top + box.height / 2

  if (place === 'list') {
    const x = box.left + 22
    const top = box.top - 72
    const to = { x, y: box.top - 10 }
    return {
      words: { left: x + 52, top, maxWidth: screen - x - 76 },
      arrow: arrow({ x: x + 42, y: top + 15 }, { x, y: top + 16 }, to),
    }
  }
  if (place === 'right') {
    const edge = cx + reach(box.width) * 1.03 + 10
    const left = edge + 72
    const top = cy - 22
    return {
      words: { left, top, maxWidth: Math.min(300, screen - left - 24) },
      arrow: arrow(
        { x: left - 10, y: top + 16 },
        { x: edge + 34, y: cy + 26 },
        { x: edge, y: cy + 6 },
      ),
    }
  }
  // On a later line of the sentence: over the top of it, down past its end.
  const later = sentence !== null && box.top - sentence.top > 30
  const x = later ? box.left + box.width * 0.85 : cx
  const to = { x, y: cy - reach(box.height) * 1.03 - 8 }
  const top = later ? sentence.top - 50 : to.y - 74
  // On the side with more room.
  if (place === 'above-left' || x > screen / 2)
    return {
      words: {
        right: screen - x + 62,
        top,
        maxWidth: Math.min(460, x - 86),
        textAlign: 'right' as const,
      },
      arrow: arrow({ x: x - 52, y: top + 16 }, { x, y: top + 14 }, to),
    }
  return {
    words: { left: x + 62, top, maxWidth: Math.min(460, screen - x - 86) },
    arrow: arrow({ x: x + 52, y: top + 16 }, { x, y: top + 14 }, to),
  }
}
