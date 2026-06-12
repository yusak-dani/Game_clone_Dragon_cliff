// ─────────────────────────────────────────────────────────────
// ID GENERATOR — Dragon Cliff Web Clone
// Centralized, deterministic ID generation for all game entities.
// ─────────────────────────────────────────────────────────────

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Math.random().toString(36).substring(2, 10)}-${Date.now().toString(36)}`;
}

/**
 * Reset all counters. Used for testing or game restart.
 */
export function resetIdCounters(): void {
  // No-op. IDs are now truly random so resetting counters is not necessary.
}
