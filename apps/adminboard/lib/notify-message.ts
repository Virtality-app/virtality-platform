/**
 * The reason a failure toast shows under its title: the error's own message,
 * or nothing when the error carries no message or only repeats the title.
 */
export function failureReason(
  title: string,
  error: unknown,
): string | undefined {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : ''
  const reason = message.trim()

  if (!reason || reason === title.trim()) {
    return undefined
  }

  return reason
}
