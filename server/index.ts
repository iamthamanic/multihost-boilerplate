/**
 * Cloud API entry — selects transport via CLOUD_PROVIDER env.
 * Location: server/index.ts
 */

import { serve } from "@hono/node-server";
import { createApp } from "./create-app.js";
import { createTransport } from "./transport/create-transport.js";

const transport = createTransport();
const app = createApp(transport);
const port = Number(process.env.CLOUD_API_PORT ?? 8787);

console.log(
  `Cloud API [${transport.provider}] listening on http://localhost:${port}`,
);
serve({ fetch: app.fetch, port });
