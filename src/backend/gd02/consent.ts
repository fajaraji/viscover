/** Forge requires its authentication signal to escape the resolver to prompt for consent. */
export function rethrowConsentRequired(error: unknown): void {
  if (error instanceof Error && error.name === 'NEEDS_AUTHENTICATION_ERR') throw error;
}
