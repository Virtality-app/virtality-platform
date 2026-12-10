/** Copy for the `error.data.code` values the Game procedures send. */
const GAME_ERROR_COPY: Record<string, string> = {
  NOT_FOUND: 'This game no longer exists. Reload the list.',
  INVALID_GAME_ID:
    'The Game ID must start with a letter and use only letters, digits and underscores (64 characters at most).',
  GAME_ID_TAKEN: 'Another game already has this Game ID.',
  GAME_ID_FIXED: 'The Game ID cannot change once the game has been published.',
  TITLE_REQUIRED: 'Add a title.',
  TITLE_TOO_LONG: 'The title can be 120 characters at most.',
  DESCRIPTION_TOO_LONG: 'The description can be 500 characters at most.',
  INVALID_THUMBNAIL:
    'The thumbnail must be a JPEG, PNG or WebP image up to 5 MB.',
  NOT_PUBLISHABLE: 'Only a Draft or Unpublished game can be published.',
  NOT_PUBLISHED: 'Only a Published game can be unpublished.',
  PUBLISH_PRECONDITIONS: 'Add a title and a thumbnail to publish this game.',
}

export function gameErrorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null
  const data = (error as { data?: unknown }).data
  if (typeof data !== 'object' || data === null) return null
  const code = (data as { code?: unknown }).code
  return typeof code === 'string' ? code : null
}

/** A sentence for the person, or the error's own message when the code is unknown. */
export function gameErrorMessage(error: unknown): string | undefined {
  const code = gameErrorCode(error)
  if (code && GAME_ERROR_COPY[code]) return GAME_ERROR_COPY[code]
  return error instanceof Error ? error.message : undefined
}
