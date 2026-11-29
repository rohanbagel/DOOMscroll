export function groupError(error: unknown, fallback: string) {
  return error instanceof Error && [
    'Too many attempts. Try again in a minute.',
    'That invite code does not match a group.',
  ].includes(error.message) ? error.message : fallback;
}
