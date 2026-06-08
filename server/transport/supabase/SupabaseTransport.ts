/**
 * Supabase CloudTransport — deploy OpenAPI contract to Supabase (Postgres + Realtime).
 * Location: server/transport/supabase/SupabaseTransport.ts
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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

function rowToItem(row: Record<string, unknown>): CloudItem {
  return {
    id: String(row.item_id),
    title: String(row.title ?? ""),
    body: String(row.body ?? ""),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export class SupabaseTransport implements CloudTransport {
  readonly provider = "supabase";

  private readonly url = requireEnv("SUPABASE_URL");
  private readonly anonKey = requireEnv("SUPABASE_ANON_KEY");
  private readonly serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  private readonly sseListeners = new Map<string, Set<(e: RealtimeEvent) => void>>();
  private realtimeChannel: ReturnType<SupabaseClient["channel"]> | null = null;

  private admin(): SupabaseClient {
    return createClient(this.url, this.serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private normalizeToken(token: string): string {
    return token.startsWith("Bearer ") ? token.slice(7) : token;
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const client = createClient(this.url, this.anonKey, {
      auth: { persistSession: false },
    });
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.session || !data.user) {
      throw new TransportAuthError("Invalid credentials");
    }
    return {
      accessToken: data.session.access_token,
      userId: data.user.id,
      email: data.user.email ?? email,
    };
  }

  async signOut(accessToken: string): Promise<void> {
    void accessToken;
    /* JWT expiry; optional provider revoke in production */
  }

  async resolveUserId(accessToken: string): Promise<string | null> {
    const client = createClient(this.url, this.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(
      this.normalizeToken(accessToken),
    );
    if (error || !data.user) return null;
    return data.user.id;
  }

  async promote(accessToken: string, input: PromoteInput): Promise<PromoteResult> {
    const userId = await this.requireUser(accessToken);
    const db = this.admin();

    const { data: existing } = await db
      .from("promote_keys")
      .select("cloud_project_id")
      .eq("local_project_id", input.localProjectId)
      .maybeSingle();

    if (existing?.cloud_project_id) {
      const { data: project } = await db
        .from("projects")
        .select("title")
        .eq("id", existing.cloud_project_id)
        .single();
      return {
        cloudProjectId: existing.cloud_project_id,
        title: String(project?.title ?? input.title),
        idempotent: true,
      };
    }

    const maxBytes = Number(process.env.PROMOTE_MAX_BYTES ?? 52_428_800);
    validatePromoteBundle(input.bundle);
    assertBundleSize(input.bundle, maxBytes);

    const items = await extractItemsFromDatabaseBase64(
      input.bundle.databaseBase64,
    );

    const { data: project, error: projectError } = await db
      .from("projects")
      .insert({
        title: input.title,
        local_project_id: input.localProjectId,
        manifest_json: input.bundle.manifest,
        database_base64: input.bundle.databaseBase64,
        status: "committed",
      })
      .select("id, title")
      .single();

    if (projectError || !project) {
      throw new Error(projectError?.message ?? "Failed to create project");
    }

    if (items.length) {
      await db.from("items").insert(
        items.map((item) => ({
          project_id: project.id,
          item_id: item.id,
          title: item.title,
          body: item.body,
          updated_at: item.updatedAt,
        })),
      );
    }

    if (input.bundle.assets?.length) {
      await db.from("project_assets").insert(
        input.bundle.assets.map((asset) => ({
          project_id: project.id,
          relative_path: asset.relativePath,
          content_base64: asset.contentBase64,
        })),
      );
    }

    await db.from("promote_keys").insert({
      local_project_id: input.localProjectId,
      cloud_project_id: project.id,
    });

    await db.from("project_members").insert({
      project_id: project.id,
      user_id: userId,
      role: "owner",
    });

    return {
      cloudProjectId: project.id,
      title: project.title,
      idempotent: false,
    };
  }

  async listProjects(accessToken: string): Promise<CloudProjectSummary[]> {
    const userId = await this.requireUser(accessToken);
    const { data: memberships, error } = await this.admin()
      .from("project_members")
      .select("project_id, projects(id, title, created_at)")
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return (memberships ?? []).map((row) => {
      const project = row.projects as {
        id: string;
        title: string;
        created_at: string;
      } | null;
      return {
        id: String(project?.id ?? row.project_id),
        title: String(project?.title ?? ""),
        createdAt: String(project?.created_at ?? new Date().toISOString()),
      };
    });
  }

  async createProject(
    accessToken: string,
    input: { title: string },
  ): Promise<{ cloudProjectId: string }> {
    const userId = await this.requireUser(accessToken);
    const { data: project, error } = await this.admin()
      .from("projects")
      .insert({ title: input.title, status: "committed" })
      .select("id")
      .single();
    if (error || !project) {
      throw new Error(error?.message ?? "Failed to create project");
    }
    await this.admin().from("project_members").insert({
      project_id: project.id,
      user_id: userId,
      role: "owner",
    });
    return { cloudProjectId: project.id };
  }

  async getProject(
    accessToken: string,
    projectId: string,
  ): Promise<CloudProjectMeta> {
    await this.requireUser(accessToken);
    const { data, error } = await this.admin()
      .from("projects")
      .select("id, title, created_at, local_project_id, manifest_json")
      .eq("id", projectId)
      .single();
    if (error || !data) throw new TransportNotFoundError("Project not found");
    return {
      id: data.id,
      title: data.title,
      createdAt: data.created_at,
      localProjectId: data.local_project_id ?? undefined,
      manifest: data.manifest_json as Record<string, unknown> | undefined,
    };
  }

  async refreshArchiveSnapshot(
    accessToken: string,
    projectId: string,
  ): Promise<ArchiveSnapshot> {
    await this.requireUser(accessToken);
    const db = this.admin();
    const { data: project, error } = await db
      .from("projects")
      .select("manifest_json, database_base64")
      .eq("id", projectId)
      .single();
    if (error || !project?.database_base64 || !project.manifest_json) {
      throw new TransportNotFoundError("No archive snapshot for project");
    }
    const { data: assets } = await db
      .from("project_assets")
      .select("relative_path, content_base64")
      .eq("project_id", projectId);
    return {
      manifest: project.manifest_json as Record<string, unknown>,
      databaseBase64: project.database_base64,
      assets: (assets ?? []).map((row) => ({
        relativePath: row.relative_path,
        contentBase64: row.content_base64,
      })),
    };
  }

  async getProjectRole(
    accessToken: string,
    projectId: string,
  ): Promise<ProjectRole | null> {
    const userId = await this.resolveUserId(accessToken);
    if (!userId) return null;
    const { data } = await this.admin()
      .from("project_members")
      .select("role")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .maybeSingle();
    return data?.role ? (data.role as ProjectRole) : null;
  }

  async listItems(accessToken: string, projectId: string): Promise<CloudItem[]> {
    await this.requireUser(accessToken);
    const { data, error } = await this.admin()
      .from("items")
      .select("item_id, title, body, updated_at")
      .eq("project_id", projectId)
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => rowToItem(row as Record<string, unknown>));
  }

  async createItem(
    accessToken: string,
    projectId: string,
    input: { title: string; body?: string },
  ): Promise<CloudItem> {
    await this.requireUser(accessToken);
    const itemId = crypto.randomUUID();
    const now = new Date().toISOString();
    const { data, error } = await this.admin()
      .from("items")
      .insert({
        project_id: projectId,
        item_id: itemId,
        title: input.title,
        body: input.body ?? "",
        updated_at: now,
      })
      .select("item_id, title, body, updated_at")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Create failed");
    const item = rowToItem(data as Record<string, unknown>);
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
    const { data: existing, error: findError } = await this.admin()
      .from("items")
      .select("item_id, title, body, updated_at")
      .eq("project_id", projectId)
      .eq("item_id", itemId)
      .maybeSingle();
    if (findError || !existing) {
      throw new TransportNotFoundError("Item not found");
    }

    const now = new Date().toISOString();
    const { data, error } = await this.admin()
      .from("items")
      .update({
        title: input.title ?? existing.title,
        body: input.body ?? existing.body,
        updated_at: now,
      })
      .eq("project_id", projectId)
      .eq("item_id", itemId)
      .select("item_id, title, body, updated_at")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Update failed");
    const item = rowToItem(data as Record<string, unknown>);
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
    const { error, count } = await this.admin()
      .from("items")
      .delete({ count: "exact" })
      .eq("project_id", projectId)
      .eq("item_id", itemId);
    if (error) throw new Error(error.message);
    if (!count) throw new TransportNotFoundError("Item not found");
    this.emitRealtime(projectId, {
      type: "item.deleted",
      entityId: itemId,
      patch: {},
    });
  }

  async projectExists(accessToken: string, projectId: string): Promise<boolean> {
    await this.requireUser(accessToken);
    const { data } = await this.admin()
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .maybeSingle();
    return Boolean(data);
  }

  subscribe(projectId: string, listener: (event: RealtimeEvent) => void): () => void {
    if (!this.sseListeners.has(projectId)) {
      this.sseListeners.set(projectId, new Set());
      this.ensureRealtimeBridge();
    }
    this.sseListeners.get(projectId)!.add(listener);
    return () => this.sseListeners.get(projectId)?.delete(listener);
  }

  private ensureRealtimeBridge(): void {
    if (this.realtimeChannel) return;
    const client = this.admin();
    this.realtimeChannel = client
      .channel("multihost-items")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "items" },
        (payload) => {
          const row = (payload.new ?? payload.old) as Record<string, unknown>;
          const projectId = String(row?.project_id ?? "");
          if (!projectId) return;
          const type =
            payload.eventType === "INSERT"
              ? "item.created"
              : payload.eventType === "UPDATE"
                ? "item.updated"
                : "item.deleted";
          const entityId = String(row?.item_id ?? "");
          this.emitRealtime(projectId, {
            type,
            entityId,
            patch: payload.new ?? {},
          });
        },
      )
      .subscribe();
  }

  private emitRealtime(projectId: string, event: RealtimeEvent): void {
    for (const listener of this.sseListeners.get(projectId) ?? []) {
      listener(event);
    }
  }

  private async requireUser(accessToken: string): Promise<string> {
    const userId = await this.resolveUserId(accessToken);
    if (!userId) throw new TransportAuthError("Unauthorized");
    return userId;
  }
}
