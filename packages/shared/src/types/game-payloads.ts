import { z } from 'zod'
import type {
  GameLoadFailedPayload,
  GameLoadPayload,
  GameStatePayload,
  GameRunEndPayload,
  GameRunStartPayload,
  GameSetupStepPayload,
  SpaceSetupStartAckPayload,
  SpaceStatusPayload,
} from './socket-events.js'
import { GAME_ROOM_PROBLEMS } from './socket-events.js'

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

export const GameLoadFailedPayloadSchema = z.object({
  reason: z.enum(['busy', 'unknownGame', 'roomNotUsable']),
  // Older headset builds leave it out. One this console doesn't know reads
  // as null too, so the refusal itself still gets through.
  problem: z
    .enum(GAME_ROOM_PROBLEMS)
    .nullish()
    .transform((value) => value ?? null)
    .catch(null),
})

export const GameStatePayloadSchema = z.object({
  game: z.string().min(1).nullable(),
  currentRunNumber: z.number().int().positive().nullable(),
  runs: z.array(GameRunEndPayloadSchema),
  // Older headset builds leave it out: not paused.
  paused: z.boolean().default(false),
  // Builds before 0.1.19 leave it out: no step.
  setupStep: z
    .string()
    .min(1)
    .nullish()
    .transform((value) => value ?? null)
    .catch(null),
})

export const GameSetupStepPayloadSchema = z.object({
  step: z.string().min(1),
})

/**
 * The headset leaves a null flag out of its JSON (`spaceStatus` arrives as
 * `{"access":true,"scanned":true}` with no game loaded), so a missing one
 * means `null`.
 */
const headsetFlag = z
  .boolean()
  .nullish()
  .transform((value) => value ?? null)

export const SpaceStatusPayloadSchema = z.object({
  access: z.boolean(),
  scanned: headsetFlag,
  usable: headsetFlag,
})

export const SpaceSetupStartAckPayloadSchema = z.object({
  started: z.boolean(),
  reason: z.literal('busy').optional(),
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

export function parseGameLoadFailedPayload(
  raw: unknown,
): GameLoadFailedPayload | null {
  return parseWith(GameLoadFailedPayloadSchema, raw)
}

export function parseGameStatePayload(raw: unknown): GameStatePayload | null {
  return parseWith(GameStatePayloadSchema, raw)
}

export function parseGameSetupStepPayload(
  raw: unknown,
): GameSetupStepPayload | null {
  return parseWith(GameSetupStepPayloadSchema, raw)
}

export function parseSpaceStatusPayload(
  raw: unknown,
): SpaceStatusPayload | null {
  return parseWith(SpaceStatusPayloadSchema, raw)
}

export function parseSpaceSetupStartAckPayload(
  raw: unknown,
): SpaceSetupStartAckPayload | null {
  return parseWith(SpaceSetupStartAckPayloadSchema, raw)
}
