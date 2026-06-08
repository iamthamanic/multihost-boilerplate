/**
 * Domain backend contract — stable repository surface.
 * Location: src/backend/AppBackend.ts
 */

import type { AuthProvider } from "@/lib/auth/AuthProvider";

export interface ProjectRecord {
  projectId: string;
  title: string;
  hostingMode: string;
  updatedAt: string;
}

export interface ItemRecord {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

export interface ItemInput {
  title: string;
  body?: string;
}

export interface ProjectRepository {
  getCurrent(): Promise<ProjectRecord | null>;
}

export interface ItemRepository {
  list(): Promise<ItemRecord[]>;
  getById(id: string): Promise<ItemRecord | null>;
  create(input: ItemInput): Promise<ItemRecord>;
  update(id: string, input: Partial<ItemInput>): Promise<ItemRecord>;
  delete(id: string): Promise<void>;
}

export interface AppBackend {
  readonly auth: AuthProvider;
  readonly projects: ProjectRepository;
  readonly items: ItemRepository;
}

export interface ProjectRealtimeEvent {
  type: string;
  entityId: string;
  patch: Record<string, unknown>;
}

export interface CloudLiveBackend extends AppBackend {
  subscribe(
    cloudProjectId: string,
    onEvent: (event: ProjectRealtimeEvent) => void,
  ): () => void;
}
