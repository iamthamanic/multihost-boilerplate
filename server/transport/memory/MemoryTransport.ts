/**
 * In-memory CloudTransport — default dev provider (KISS).
 * Location: server/transport/memory/MemoryTransport.ts
 */

import {
  assertBundleSize,
  extractItemsFromDatabaseBase64,
  validatePromoteBundle,
} from "../promote-bundle.js";
import type {
  ArchiveSnapshot,
  AuthResult,
  CloudItem,
  CloudProjectMeta,
  CloudProjectSummary,
  CloudTransport,
  ProjectRole,
  PromoteInput,
  PromoteResult,
  RealtimeEvent,
} from "../types.js";

interface CloudUser {
  id: string;
  email: string;
  password: string;
}

interface CloudProject {
  id: string;
  title: string;
  localProjectId?: string;
  items: Map<string, CloudItem>;
  createdAt: string;
  manifest?: Record<string, unknown>;
  databaseBase64?: string;
  assets: Map<string, string>;
  status: "pending" | "committed";
}

type Listener = (event: RealtimeEvent) => void;

export class MemoryTransport implements CloudTransport {
  readonly provider = "memory";

  private readonly users: CloudUser[] = [
    {
      id: "user-demo-1",
      email: "demo@multihost.local",
      password: "demo1234",
    },
  ];

  private readonly sessions = new Map<string, string>();
  private readonly projects = new Map<string, CloudProject>();
  private readonly promoteKeys = new Map<string, string>();
  private readonly members = new Map<string, Map<string, ProjectRole>>();
  private readonly listeners = new Map<string, Set<Listener>>();

  async signIn(email: string, password: string): Promise<AuthResult> {
    const user = this.users.find(
      (u) => u.email === email && u.password === password,
    );
    if (!user) throw new TransportAuthError("Invalid credentials");
    const accessToken = `tok_${crypto.randomUUID()}`;
    this.sessions.set(accessToken, user.id);
    return { accessToken, userId: user.id, email: user.email };
  }

  async signOut(accessToken: string): Promise<void> {
    this.sessions.delete(this.normalizeToken(accessToken));
  }

  async resolveUserId(accessToken: string): Promise<string | null> {
    return this.sessions.get(this.normalizeToken(accessToken)) ?? null;
  }

  async promote(accessToken: string, input: PromoteInput): Promise<PromoteResult> {
    const userId = await this.requireUser(accessToken);
    const existing = this.promoteKeys.get(input.localProjectId);
    if (existing) {
      const project = this.projects.get(existing);
      if (project?.status === "committed") {
        return {
          cloudProjectId: existing,
          title: project.title,
          idempotent: true,
        };
      }
    }

    const maxBytes = Number(process.env.PROMOTE_MAX_BYTES ?? 52_428_800);
    validatePromoteBundle(input.bundle);
    assertBundleSize(input.bundle, maxBytes);

    let projectId: string | null = null;
    try {
      const items = await extractItemsFromDatabaseBase64(
        input.bundle.databaseBase64,
      );
      const project = this.createProjectRecord({
        title: input.title,
        localProjectId: input.localProjectId,
        items,
        manifest: input.bundle.manifest,
        databaseBase64: input.bundle.databaseBase64,
        assets: input.bundle.assets ?? [],
      });
      projectId = project.id;
      project.status = "committed";
      this.promoteKeys.set(input.localProjectId, project.id);
      this.setMember(userId, project.id, "owner");

      return {
        cloudProjectId: project.id,
        title: project.title,
        idempotent: false,
      };
    } catch (err) {
      if (projectId) {
        this.projects.delete(projectId);
        this.members.delete(projectId);
      }
      throw err;
    }
  }

  async listProjects(accessToken: string): Promise<CloudProjectSummary[]> {
    const userId = await this.requireUser(accessToken);
    const result: CloudProjectSummary[] = [];
    for (const [projectId, project] of this.projects) {
      if (project.status !== "committed") continue;
      const role = this.members.get(projectId)?.get(userId);
      if (!role) continue;
      result.push({
        id: project.id,
        title: project.title,
        createdAt: project.createdAt,
      });
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createProject(
    accessToken: string,
    input: { title: string },
  ): Promise<{ cloudProjectId: string }> {
    const userId = await this.requireUser(accessToken);
    const project = this.createProjectRecord({ title: input.title });
    project.status = "committed";
    this.setMember(userId, project.id, "owner");
    return { cloudProjectId: project.id };
  }

  async getProject(
    accessToken: string,
    projectId: string,
  ): Promise<CloudProjectMeta> {
    await this.requireUser(accessToken);
    const project = this.requireProject(projectId);
    return {
      id: project.id,
      title: project.title,
      createdAt: project.createdAt,
      localProjectId: project.localProjectId,
      manifest: project.manifest,
    };
  }

  async refreshArchiveSnapshot(
    accessToken: string,
    projectId: string,
  ): Promise<ArchiveSnapshot> {
    await this.requireUser(accessToken);
    const project = this.requireProject(projectId);
    if (!project.databaseBase64 || !project.manifest) {
      throw new TransportNotFoundError("No archive snapshot for project");
    }
    const assets = [...project.assets.entries()].map(
      ([relativePath, contentBase64]) => ({
        relativePath,
        contentBase64,
      }),
    );
    return {
      manifest: project.manifest,
      databaseBase64: project.databaseBase64,
      assets,
    };
  }

  async getProjectRole(
    accessToken: string,
    projectId: string,
  ): Promise<ProjectRole | null> {
    const userId = await this.resolveUserId(accessToken);
    if (!userId) return null;
    return this.members.get(projectId)?.get(userId) ?? null;
  }

  async listItems(_accessToken: string, projectId: string): Promise<CloudItem[]> {
    const project = this.requireProject(projectId);
    return [...project.items.values()];
  }

  async createItem(
    accessToken: string,
    projectId: string,
    input: { title: string; body?: string },
  ): Promise<CloudItem> {
    await this.requireUser(accessToken);
    const project = this.requireProject(projectId);

    const item: CloudItem = {
      id: crypto.randomUUID(),
      title: input.title,
      body: input.body ?? "",
      updatedAt: new Date().toISOString(),
    };
    project.items.set(item.id, item);
    this.broadcast(projectId, {
      type: "item.created",
      entityId: item.id,
      patch: item,
    });
    return item;
  }

  async updateItem(
    accessToken: string,
    projectId: string,
    itemId: string,
    input: { title?: string; body?: string },
  ): Promise<CloudItem> {
    await this.requireUser(accessToken);
    const project = this.requireProject(projectId);

    const existing = project.items.get(itemId);
    if (!existing) throw new TransportNotFoundError("Item not found");

    const updated: CloudItem = {
      ...existing,
      title: input.title ?? existing.title,
      body: input.body ?? existing.body,
      updatedAt: new Date().toISOString(),
    };
    project.items.set(itemId, updated);
    this.broadcast(projectId, {
      type: "item.updated",
      entityId: itemId,
      patch: updated,
    });
    return updated;
  }

  async deleteItem(
    accessToken: string,
    projectId: string,
    itemId: string,
  ): Promise<void> {
    await this.requireUser(accessToken);
    const project = this.requireProject(projectId);
    if (!project.items.has(itemId)) {
      throw new TransportNotFoundError("Item not found");
    }
    project.items.delete(itemId);
    this.broadcast(projectId, {
      type: "item.deleted",
      entityId: itemId,
      patch: {},
    });
  }

  async projectExists(_accessToken: string, projectId: string): Promise<boolean> {
    const project = this.projects.get(projectId);
    return Boolean(project && project.status === "committed");
  }

  subscribe(projectId: string, listener: (event: RealtimeEvent) => void): () => void {
    if (!this.listeners.has(projectId)) {
      this.listeners.set(projectId, new Set());
    }
    this.listeners.get(projectId)!.add(listener);
    return () => this.listeners.get(projectId)?.delete(listener);
  }

  private createProjectRecord(input: {
    title: string;
    localProjectId?: string;
    items?: CloudItem[];
    manifest?: Record<string, unknown>;
    databaseBase64?: string;
    assets?: { relativePath: string; contentBase64: string }[];
  }): CloudProject {
    const id = crypto.randomUUID();
    const project: CloudProject = {
      id,
      title: input.title,
      localProjectId: input.localProjectId,
      items: new Map(),
      createdAt: new Date().toISOString(),
      manifest: input.manifest,
      databaseBase64: input.databaseBase64,
      assets: new Map(),
      status: "pending",
    };
    for (const item of input.items ?? []) {
      project.items.set(item.id, item);
    }
    for (const asset of input.assets ?? []) {
      project.assets.set(asset.relativePath, asset.contentBase64);
    }
    this.projects.set(id, project);
    return project;
  }

  private requireProject(projectId: string): CloudProject {
    const project = this.projects.get(projectId);
    if (!project || project.status !== "committed") {
      throw new TransportNotFoundError("Project not found");
    }
    return project;
  }

  private setMember(
    userId: string,
    projectId: string,
    role: ProjectRole,
  ): void {
    if (!this.members.has(projectId)) {
      this.members.set(projectId, new Map());
    }
    this.members.get(projectId)!.set(userId, role);
  }

  private broadcast(projectId: string, event: RealtimeEvent): void {
    for (const listener of this.listeners.get(projectId) ?? []) {
      listener(event);
    }
  }

  private normalizeToken(token: string): string {
    return token.startsWith("Bearer ") ? token.slice(7) : token;
  }

  private async requireUser(accessToken: string): Promise<string> {
    const userId = await this.resolveUserId(accessToken);
    if (!userId) throw new TransportAuthError("Unauthorized");
    return userId;
  }
}

export class TransportAuthError extends Error {
  readonly status = 401;
  constructor(message: string) {
    super(message);
    this.name = "TransportAuthError";
  }
}

export class TransportNotFoundError extends Error {
  readonly status = 404;
  constructor(message: string) {
    super(message);
    this.name = "TransportNotFoundError";
  }
}
