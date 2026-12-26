export function didAuthenticatedAccountChange(
  activeUserId: string | null,
  persistedUserId: string | null,
  incomingUserId: string,
): boolean {
  return (activeUserId !== null && activeUserId !== incomingUserId)
    || (persistedUserId !== null && persistedUserId !== incomingUserId);
}
