import { describe, expect, it } from "vitest";
import { MemoryTransport } from "../transport/memory/MemoryTransport.js";
import { requireProjectRole } from "./authz.js";

describe("authz middleware", () => {
  it("requires minimum project role", async () => {
    const transport = new MemoryTransport();
    const { accessToken } = await transport.signIn(
      "demo@multihost.local",
      "demo1234",
    );
    const { cloudProjectId } = await transport.createProject(accessToken, {
      title: "Authz",
    });

    await expect(
      requireProjectRole(transport, accessToken, cloudProjectId, "owner"),
    ).resolves.toBe("owner");

    await expect(
      requireProjectRole(transport, "Bearer invalid", cloudProjectId, "viewer"),
    ).rejects.toThrow("Forbidden");
  });
});
