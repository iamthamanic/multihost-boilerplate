/**
 * OpenAPI v1 Hono app — routes delegate to CloudTransport only.
 * Location: server/create-app.ts
 */

import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { z } from "zod";
import {
  requireProjectRole,
  requireUserId,
} from "./middleware/authz.js";
import { createRateLimitMiddleware } from "./middleware/rate-limit.js";
import {
  TransportAuthError,
  TransportNotFoundError,
} from "./transport/memory/MemoryTransport.js";
import {
  TransportBundleError,
  TransportPayloadTooLargeError,
} from "./transport/promote-bundle.js";
import type { CloudTransport } from "./transport/types.js";
import {
  CreateItemSchema,
  CreateProjectSchema,
  PromoteBodySchema,
  SignInSchema,
  UpdateItemSchema,
} from "./validation/schemas.js";

export function createApp(transport: CloudTransport): Hono {
  const app = new Hono();
  const corsOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:3000,http://127.0.0.1:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const rateLimitRpm = Number(process.env.RATE_LIMIT_RPM ?? 120);

  app.use(
    "*",
    cors({
      origin: corsOrigins,
      allowHeaders: ["Content-Type", "Authorization"],
    }),
  );

  app.use("/v1/*", createRateLimitMiddleware(rateLimitRpm));

  app.get("/health", (c) =>
    c.json({ ok: true, provider: transport.provider }),
  );

  app.post("/v1/auth/signin", async (c) => {
    try {
      const body = SignInSchema.parse(await c.req.json());
      const result = await transport.signIn(body.email, body.password);
      return c.json(result);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.post("/v1/auth/signout", async (c) => {
    await transport.signOut(c.req.header("Authorization") ?? "");
    return c.body(null, 204);
  });

  app.get("/v1/auth/session", async (c) => {
    try {
      const userId = await requireUserId(
        transport,
        c.req.header("Authorization") ?? "",
      );
      return c.json({ userId, active: true });
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.get("/v1/projects", async (c) => {
    try {
      const projects = await transport.listProjects(
        c.req.header("Authorization") ?? "",
      );
      return c.json(projects);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.post("/v1/projects", async (c) => {
    try {
      await requireUserId(transport, c.req.header("Authorization") ?? "");
      const body = CreateProjectSchema.parse(await c.req.json());
      const result = await transport.createProject(
        c.req.header("Authorization") ?? "",
        body,
      );
      return c.json(result, 201);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.get("/v1/projects/:projectId", async (c) => {
    try {
      await requireProjectRole(
        transport,
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        "viewer",
      );
      const project = await transport.getProject(
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
      );
      return c.json(project);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.get("/v1/projects/:projectId/archive-snapshot", async (c) => {
    try {
      await requireProjectRole(
        transport,
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        "viewer",
      );
      const snapshot = await transport.refreshArchiveSnapshot(
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
      );
      return c.json(snapshot);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.post("/v1/projects/promote", async (c) => {
    try {
      await requireUserId(transport, c.req.header("Authorization") ?? "");
      const body = PromoteBodySchema.parse(await c.req.json());
      const result = await transport.promote(
        c.req.header("Authorization") ?? "",
        {
          localProjectId: body.localProjectId,
          title: body.title,
          bundle: body.bundle,
        },
      );
      return c.json(result, result.idempotent ? 200 : 201);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.get("/v1/projects/:projectId/items", async (c) => {
    try {
      await requireProjectRole(
        transport,
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        "viewer",
      );
      const items = await transport.listItems(
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
      );
      return c.json(items);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.post("/v1/projects/:projectId/items", async (c) => {
    try {
      await requireProjectRole(
        transport,
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        "editor",
      );
      const body = CreateItemSchema.parse(await c.req.json());
      const item = await transport.createItem(
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        body,
      );
      return c.json(item, 201);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.patch("/v1/projects/:projectId/items/:itemId", async (c) => {
    try {
      await requireProjectRole(
        transport,
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        "editor",
      );
      const body = UpdateItemSchema.parse(await c.req.json());
      const item = await transport.updateItem(
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        c.req.param("itemId"),
        body,
      );
      return c.json(item);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.delete("/v1/projects/:projectId/items/:itemId", async (c) => {
    try {
      await requireProjectRole(
        transport,
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        "editor",
      );
      await transport.deleteItem(
        c.req.header("Authorization") ?? "",
        c.req.param("projectId"),
        c.req.param("itemId"),
      );
      return c.body(null, 204);
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  app.get("/v1/projects/:projectId/events", async (c) => {
    const token = c.req.header("Authorization") ?? "";
    try {
      const userId = await transport.resolveUserId(token);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);

      const projectId = c.req.param("projectId");
      const role = await transport.getProjectRole(token, projectId);
      if (!role) return c.json({ error: "Forbidden" }, 403);
      if (!(await transport.projectExists(token, projectId))) {
        return c.json({ error: "Not found" }, 404);
      }

      return streamSSE(c, async (stream) => {
        const unsubscribe = transport.subscribe(projectId, (event) => {
          void stream.writeSSE({
            data: JSON.stringify(event),
            event: "project",
          });
        });
        await stream.writeSSE({ data: "connected", event: "ready" });
        await new Promise<void>((resolve) => {
          stream.onAbort(() => {
            unsubscribe();
            resolve();
          });
        });
      });
    } catch (err) {
      return mapRouteError(c, err);
    }
  });

  return app;
}

function mapRouteError(c: import("hono").Context, err: unknown) {
  if (err instanceof z.ZodError) {
    return c.json({ error: err.issues[0]?.message ?? "Validation failed" }, 400);
  }
  if (err instanceof TransportAuthError) {
    return c.json({ error: err.message }, err.status);
  }
  if (err instanceof TransportNotFoundError) {
    return c.json({ error: err.message }, err.status);
  }
  if (err instanceof TransportBundleError) {
    return c.json({ error: err.message }, err.status);
  }
  if (err instanceof TransportPayloadTooLargeError) {
    return c.json({ error: err.message }, err.status);
  }
  throw err;
}
