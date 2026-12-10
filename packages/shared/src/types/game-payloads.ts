import { z } from 'zod'
import type {
  GameLoadPayload,
  GameRunEndPayload,
  GameRunStartPayload,
} from './socket-events.js'

const count = z.number().int().nonnegative()
const seconds = z.number().nonnegative()

export const GameRunStartPayloadSchema = z.object({
  runNumber: z.number().int().positive(),
})

export const GameRunEndPayloadSchema = z.object({
  runNumber: z.number().int().positive(),
  score: count,
  level: count,
  bestCombo: count,
  cubesPlaced: count,
  bombsDefused: count,
  bombsExploded: count,
  runSec: seconds,
  plankSec: seconds,
  cutShort: z.boolean(),
})

export const GameLoadPayloadSchema = z.object({
  game: z.string().min(1),
  language: z.string(),
})

/**
 * A headset payload is JSON text on the wire (ADR 0003). The console's
 * `subscribe()` normally parses it first, so these accept either the text or
 * the parsed value and return `null` for anything that is not a valid payload.
 */
function parseWith<T>(schema: z.ZodType<T>, raw: unknown): T | null {
  let value = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      return null
    }
  }
  const result = schema.safeParse(value)
  return result.success ? result.data : null
}

export function parseGameRunStartPayload(
  raw: unknown,
): GameRunStartPayload | null {
  return parseWith(GameRunStartPayloadSchema, raw)
}

export function parseGameRunEndPayload(raw: unknown): GameRunEndPayload | null {
  return parseWith(GameRunEndPayloadSchema, raw)
}

export function parseGameLoadPayload(raw: unknown): GameLoadPayload | null {
  return parseWith(GameLoadPayloadSchema, raw)
}
