/**
 * Zod schemas for OpenAPI v1 request bodies.
 * Location: server/validation/schemas.ts
 */

import { z } from "zod";

export const SignInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4).max(128),
});

export const PromoteBundleAssetSchema = z.object({
  relativePath: z.string().min(1).max(500),
  contentBase64: z.string().min(1),
});

export const PromoteBundleSchema = z.object({
  manifest: z.record(z.string(), z.unknown()),
  databaseBase64: z.string().min(1),
  assets: z.array(PromoteBundleAssetSchema).optional(),
});

export const PromoteBodySchema = z.object({
  localProjectId: z.string().min(1).max(128),
  title: z.string().min(1).max(200),
  bundle: PromoteBundleSchema,
  idempotencyKey: z.string().optional(),
});

export const CreateProjectSchema = z.object({
  title: z.string().min(1).max(200),
});

export const CreateItemSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().max(10_000).optional(),
});

export const UpdateItemSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().max(10_000).optional(),
});
