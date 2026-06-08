/**
 * Thrown when a mutation is attempted on a LOCAL_ARCHIVED project.
 * Location: src/errors/ArchiveReadOnlyError.ts
 */

export class ArchiveReadOnlyError extends Error {
  readonly code = "ARCHIVE_READ_ONLY" as const;
  readonly projectId: string;

  constructor(projectId: string) {
    super(
      `Project ${projectId} is a read-only archive. Open the cloud project to edit.`,
    );
    this.name = "ArchiveReadOnlyError";
    this.projectId = projectId;
  }
}
