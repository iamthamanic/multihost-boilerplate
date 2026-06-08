/**
 * Appwrite CloudTransport — deploy OpenAPI contract to Appwrite (DB + Realtime).
 * Location: server/transport/appwrite/AppwriteTransport.ts
 */

import { Client, Account, Databases, ID, Query } from "node-appwrite";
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
import {
  TransportAuthError,
  TransportNotFoundError,
} from "../memory/MemoryTransport.js";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

function itemFromDoc(doc: Record<string, unknown>): CloudItem {
  return {
    id: String(doc.itemId ?? doc.$id),
    title: String(doc.title ?? ""),
    body: String(doc.body ?? ""),
    updatedAt: String(doc.updatedAt ?? doc.$updatedAt ?? new Date().toISOString()),
  };
}

export class AppwriteTransport implements CloudTransport {
  readonly provider = "appwrite";

  private readonly endpoint = requireEnv("APPWRITE_ENDPOINT");
  private readonly projectId = requireEnv("APPWRITE_PROJECT_ID");
  private readonly apiKey = requireEnv("APPWRITE_API_KEY");
  private readonly databaseId = process.env.APPWRITE_DATABASE_ID ?? "multihost";
  private readonly projectsCollection =
    process.env.APPWRITE_PROJECTS_COLLECTION ?? "projects";
  private readonly itemsCollection =
    process.env.APPWRITE_ITEMS_COLLECTION ?? "items";
  private readonly promoteCollection =
    process.env.APPWRITE_PROMOTE_COLLECTION ?? "promote_keys";
  private readonly membersCollection =
    process.env.APPWRITE_MEMBERS_COLLECTION ?? "project_members";
  private readonly assetsCollection =
    process.env.APPWRITE_ASSETS_COLLECTION ?? "project_assets";

  private adminClient(): Client {
    return new Client()
      .setEndpoint(this.endpoint)
      .setProject(this.projectId)
      .setKey(this.apiKey);
  }

  private userClient(accessToken: string): Client {
    return new Client()
      .setEndpoint(this.endpoint)
      .setProject(this.projectId)
      .setSession(this.normalizeToken(accessToken));
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const client = new Client()
      .setEndpoint(this.endpoint)
      .setProject(this.projectId);
    const account = new Account(client);
    const session = await account.createEmailPasswordSession(email, password);
    const user = await account.get();
    return {
      accessToken: session.secret,
      userId: user.$id,
      email: user.email,
    };
  }

  async signOut(accessToken: string): Promise<void> {
    const client = this.userClient(accessToken);
    const account = new Account(client);
    await account.deleteSession("current").catch(() => {});
  }

  async resolveUserId(accessToken: string): Promise<string | null> {
    try {
      const account = new Account(this.userClient(accessToken));
      const user = await account.get();
      return user.$id;
    } catch {
      return null;
    }
  }

  async promote(accessToken: string, input: PromoteInput): Promise<PromoteResult> {
    const userId = await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());

    const existing = await db.listDocuments(
      this.databaseId,
      this.promoteCollection,
      [Query.equal("localProjectId", input.localProjectId)],
    );
    if (existing.documents[0]) {
      const cloudProjectId = String(existing.documents[0].cloudProjectId);
      const project = await db.getDocument(
        this.databaseId,
        this.projectsCollection,
        cloudProjectId,
      );
      return {
        cloudProjectId,
        title: String(project.title),
        idempotent: true,
      };
    }

    const maxBytes = Number(process.env.PROMOTE_MAX_BYTES ?? 52_428_800);
    validatePromoteBundle(input.bundle);
    assertBundleSize(input.bundle, maxBytes);

    const items = await extractItemsFromDatabaseBase64(
      input.bundle.databaseBase64,
    );

    const project = await db.createDocument(
      this.databaseId,
      this.projectsCollection,
      ID.unique(),
      {
        title: input.title,
        localProjectId: input.localProjectId,
        createdAt: new Date().toISOString(),
        manifestJson: JSON.stringify(input.bundle.manifest),
        databaseBase64: input.bundle.databaseBase64,
        status: "committed",
      },
    );

    for (const item of items) {
      await db.createDocument(this.databaseId, this.itemsCollection, ID.unique(), {
        projectId: project.$id,
        itemId: item.id,
        title: item.title,
        body: item.body,
        updatedAt: item.updatedAt,
      });
    }

    for (const asset of input.bundle.assets ?? []) {
      await db.createDocument(this.databaseId, this.assetsCollection, ID.unique(), {
        projectId: project.$id,
        relativePath: asset.relativePath,
        contentBase64: asset.contentBase64,
      });
    }

    await db.createDocument(this.databaseId, this.promoteCollection, ID.unique(), {
      localProjectId: input.localProjectId,
      cloudProjectId: project.$id,
    });

    await db.createDocument(this.databaseId, this.membersCollection, ID.unique(), {
      projectId: project.$id,
      userId,
      role: "owner",
    });

    return {
      cloudProjectId: project.$id,
      title: input.title,
      idempotent: false,
    };
  }

  async listProjects(accessToken: string): Promise<CloudProjectSummary[]> {
    const userId = await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());
    const memberships = await db.listDocuments(
      this.databaseId,
      this.membersCollection,
      [Query.equal("userId", userId)],
    );
    const result: CloudProjectSummary[] = [];
    for (const membership of memberships.documents) {
      const projectId = String(membership.projectId);
      const project = await db.getDocument(
        this.databaseId,
        this.projectsCollection,
        projectId,
      );
      result.push({
        id: projectId,
        title: String(project.title),
        createdAt: String(project.createdAt ?? project.$createdAt),
      });
    }
    return result;
  }

  async createProject(
    accessToken: string,
    input: { title: string },
  ): Promise<{ cloudProjectId: string }> {
    const userId = await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());
    const project = await db.createDocument(
      this.databaseId,
      this.projectsCollection,
      ID.unique(),
      {
        title: input.title,
        createdAt: new Date().toISOString(),
        status: "committed",
      },
    );
    await db.createDocument(this.databaseId, this.membersCollection, ID.unique(), {
      projectId: project.$id,
      userId,
      role: "owner",
    });
    return { cloudProjectId: project.$id };
  }

  async getProject(
    accessToken: string,
    projectId: string,
  ): Promise<CloudProjectMeta> {
    await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());
    const project = await db.getDocument(
      this.databaseId,
      this.projectsCollection,
      projectId,
    );
    return {
      id: projectId,
      title: String(project.title),
      createdAt: String(project.createdAt ?? project.$createdAt),
      localProjectId: project.localProjectId
        ? String(project.localProjectId)
        : undefined,
      manifest: project.manifestJson
        ? (JSON.parse(String(project.manifestJson)) as Record<string, unknown>)
        : undefined,
    };
  }

  async refreshArchiveSnapshot(
    accessToken: string,
    projectId: string,
  ): Promise<ArchiveSnapshot> {
    await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());
    const project = await db.getDocument(
      this.databaseId,
      this.projectsCollection,
      projectId,
    );
    if (!project.databaseBase64 || !project.manifestJson) {
      throw new TransportNotFoundError("No archive snapshot for project");
    }
    const assetsResult = await db.listDocuments(
      this.databaseId,
      this.assetsCollection,
      [Query.equal("projectId", projectId)],
    );
    return {
      manifest: JSON.parse(String(project.manifestJson)) as Record<string, unknown>,
      databaseBase64: String(project.databaseBase64),
      assets: assetsResult.documents.map((doc) => ({
        relativePath: String(doc.relativePath),
        contentBase64: String(doc.contentBase64),
      })),
    };
  }

  async getProjectRole(
    accessToken: string,
    projectId: string,
  ): Promise<ProjectRole | null> {
    const userId = await this.resolveUserId(accessToken);
    if (!userId) return null;
    const db = new Databases(this.adminClient());
    const found = await db.listDocuments(this.databaseId, this.membersCollection, [
      Query.equal("projectId", projectId),
      Query.equal("userId", userId),
    ]);
    const doc = found.documents[0];
    if (!doc) return null;
    return String(doc.role) as ProjectRole;
  }

  async listItems(accessToken: string, projectId: string): Promise<CloudItem[]> {
    await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());
    const result = await db.listDocuments(this.databaseId, this.itemsCollection, [
      Query.equal("projectId", projectId),
    ]);
    return result.documents.map((d) => itemFromDoc(d as Record<string, unknown>));
  }

  async createItem(
    accessToken: string,
    projectId: string,
    input: { title: string; body?: string },
  ): Promise<CloudItem> {
    await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());
    const now = new Date().toISOString();
    const itemId = crypto.randomUUID();
    const doc = await db.createDocument(
      this.databaseId,
      this.itemsCollection,
      ID.unique(),
      {
        projectId,
        itemId,
        title: input.title,
        body: input.body ?? "",
        updatedAt: now,
      },
    );
    const item = itemFromDoc(doc as Record<string, unknown>);
    this.emitRealtime(projectId, {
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
    const db = new Databases(this.adminClient());
    const found = await db.listDocuments(this.databaseId, this.itemsCollection, [
      Query.equal("projectId", projectId),
      Query.equal("itemId", itemId),
    ]);
    const doc = found.documents[0];
    if (!doc) throw new TransportNotFoundError("Item not found");

    const updated = await db.updateDocument(
      this.databaseId,
      this.itemsCollection,
      doc.$id,
      {
        title: input.title ?? doc.title,
        body: input.body ?? doc.body,
        updatedAt: new Date().toISOString(),
      },
    );
    const item = itemFromDoc(updated as Record<string, unknown>);
    this.emitRealtime(projectId, {
      type: "item.updated",
      entityId: item.id,
      patch: item,
    });
    return item;
  }

  async deleteItem(
    accessToken: string,
    projectId: string,
    itemId: string,
  ): Promise<void> {
    await this.requireUser(accessToken);
    const db = new Databases(this.adminClient());
    const found = await db.listDocuments(this.databaseId, this.itemsCollection, [
      Query.equal("projectId", projectId),
      Query.equal("itemId", itemId),
    ]);
    const doc = found.documents[0];
    if (!doc) throw new TransportNotFoundError("Item not found");
    await db.deleteDocument(this.databaseId, this.itemsCollection, doc.$id);
    this.emitRealtime(projectId, {
      type: "item.deleted",
      entityId: itemId,
      patch: {},
    });
  }

  async projectExists(accessToken: string, projectId: string): Promise<boolean> {
    await this.requireUser(accessToken);
    try {
      const db = new Databases(this.adminClient());
      await db.getDocument(this.databaseId, this.projectsCollection, projectId);
      return true;
    } catch {
      return false;
    }
  }

  private readonly sseListeners = new Map<string, Set<(e: RealtimeEvent) => void>>();

  subscribe(projectId: string, listener: (event: RealtimeEvent) => void): () => void {
    if (!this.sseListeners.has(projectId)) {
      this.sseListeners.set(projectId, new Set());
    }
    this.sseListeners.get(projectId)!.add(listener);
    return () => this.sseListeners.get(projectId)?.delete(listener);
  }

  private emitRealtime(projectId: string, event: RealtimeEvent): void {
    for (const listener of this.sseListeners.get(projectId) ?? []) {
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
