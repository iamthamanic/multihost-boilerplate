/**
 * Project manifest schema — Axis 3 project hosting (blueprint §7.1).
 * Location: src/local/project-manifest.ts
 */

import { z } from "zod";

export const MANIFEST_FORMAT_ID = "multihost-project";
export const MANIFEST_FILENAME = "project.json";
export const DATABASE_FILENAME = "data.sqlite";

export const ProjectHostingModeSchema = z.enum([
  "LOCAL",
  "CLOUD",
  "LOCAL_ARCHIVED",
]);

export type ProjectHostingMode = z.infer<typeof ProjectHostingModeSchema>;

export const ProjectManifestSchema = z.object({
  format: z.literal(MANIFEST_FORMAT_ID),
  version: z.number().int().positive(),
  projectId: z.string().uuid(),
  title: z.string().min(1).max(200),
  hostingMode: ProjectHostingModeSchema,
  cloudProjectId: z.string().uuid().optional(),
  promotedToCloudAt: z.string().datetime().optional(),
  archiveOfCloudId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ProjectManifest = z.infer<typeof ProjectManifestSchema>;

export class ManifestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ManifestValidationError";
  }
}

export function validateManifest(raw: unknown): ProjectManifest {
  const result = ProjectManifestSchema.safeParse(raw);
  if (!result.success) {
    throw new ManifestValidationError(result.error.message);
  }
  return result.data;
}

export function createManifest(input: {
  projectId: string;
  title: string;
  hostingMode?: ProjectHostingMode;
}): ProjectManifest {
  const now = new Date().toISOString();
  return {
    format: MANIFEST_FORMAT_ID,
    version: 1,
    projectId: input.projectId,
    title: input.title,
    hostingMode: input.hostingMode ?? "LOCAL",
    createdAt: now,
    updatedAt: now,
  };
}

export function isArchiveManifest(manifest: ProjectManifest): boolean {
  return manifest.hostingMode === "LOCAL_ARCHIVED";
}

export function isEditableManifest(manifest: ProjectManifest): boolean {
  return manifest.hostingMode === "LOCAL" || manifest.hostingMode === "CLOUD";
}
