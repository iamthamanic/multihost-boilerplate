/**
 * Promote upload progress phases (Blueprint §13).
 * Location: src/backend/promote/promote-progress.ts
 */

export type PromotePhase = "collect" | "upload" | "commit" | "archive";

export interface PromoteProgress {
  phase: PromotePhase;
  percent: number;
}

export type PromoteProgressCallback = (progress: PromoteProgress) => void;

export const PROMOTE_PHASE_LABELS: Record<PromotePhase, string> = {
  collect: "Daten sammeln",
  upload: "Upload zum Server",
  commit: "Server bestätigt",
  archive: "Lokales Archiv",
};
