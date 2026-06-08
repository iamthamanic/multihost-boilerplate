/**
 * CloudTransport — provider-neutral contract behind OpenAPI v1.
 * Location: server/transport/types.ts
 *
 * Implementations: memory | appwrite | supabase (deployment targets).
 */

export interface CloudItem {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

export interface AuthResult {
  accessToken: string;
  userId: string;
  email: string;
}

export interface PromoteBundleAsset {
  relativePath: string;
  contentBase64: string;
}

export interface PromoteBundle {
  manifest: Record<string, unknown>;
  databaseBase64: string;
  assets?: PromoteBundleAsset[];
}

export interface PromoteInput {
  localProjectId: string;
  title: string;
  bundle: PromoteBundle;
}

export interface PromoteResult {
  cloudProjectId: string;
  title: string;
  idempotent: boolean;
}

export interface CloudProjectSummary {
  id: string;
  title: string;
  createdAt: string;
}

export interface CloudProjectMeta extends CloudProjectSummary {
  localProjectId?: string;
  manifest?: Record<string, unknown>;
}

export interface ArchiveSnapshot {
  manifest: Record<string, unknown>;
  databaseBase64: string;
  assets: PromoteBundleAsset[];
}

export type ProjectRole = "owner" | "editor" | "viewer";

export interface RealtimeEvent {
  type: string;
  entityId: string;
  patch: Record<string, unknown>;
}

export interface CloudTransport {
  readonly provider: string;

  signIn(email: string, password: string): Promise<AuthResult>;
  signOut(accessToken: string): Promise<void>;
  resolveUserId(accessToken: string): Promise<string | null>;

  promote(accessToken: string, input: PromoteInput): Promise<PromoteResult>;
  listProjects(accessToken: string): Promise<CloudProjectSummary[]>;
  createProject(
    accessToken: string,
    input: { title: string },
  ): Promise<{ cloudProjectId: string }>;
  getProject(accessToken: string, projectId: string): Promise<CloudProjectMeta>;
  refreshArchiveSnapshot(
    accessToken: string,
    projectId: string,
  ): Promise<ArchiveSnapshot>;
  getProjectRole(
    accessToken: string,
    projectId: string,
  ): Promise<ProjectRole | null>;

  listItems(accessToken: string, projectId: string): Promise<CloudItem[]>;
  createItem(
    accessToken: string,
    projectId: string,
    input: { title: string; body?: string },
  ): Promise<CloudItem>;
  updateItem(
    accessToken: string,
    projectId: string,
    itemId: string,
    input: { title?: string; body?: string },
  ): Promise<CloudItem>;
  deleteItem(
    accessToken: string,
    projectId: string,
    itemId: string,
  ): Promise<void>;
  projectExists(accessToken: string, projectId: string): Promise<boolean>;

  subscribe(
    projectId: string,
    listener: (event: RealtimeEvent) => void,
  ): () => void;
}

export type CloudProvider = "memory" | "appwrite" | "supabase";
