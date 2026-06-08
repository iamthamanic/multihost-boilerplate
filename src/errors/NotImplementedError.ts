/**
 * Thrown by cloud/promote stubs until Phase 2+ implementation.
 * Location: src/errors/NotImplementedError.ts
 */

export class NotImplementedError extends Error {
  readonly code = "NOT_IMPLEMENTED" as const;

  constructor(feature: string) {
    super(`${feature} is not implemented in this boilerplate phase.`);
    this.name = "NotImplementedError";
  }
}
