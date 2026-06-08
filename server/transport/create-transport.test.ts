import { afterEach, describe, expect, it } from "vitest";
import { createTransport } from "./create-transport.js";
import { MemoryTransport } from "./memory/MemoryTransport.js";

describe("createTransport", () => {
  const original = process.env.CLOUD_PROVIDER;

  afterEach(() => {
    if (original === undefined) delete process.env.CLOUD_PROVIDER;
    else process.env.CLOUD_PROVIDER = original;
  });

  it("defaults to memory transport", () => {
    delete process.env.CLOUD_PROVIDER;
    const transport = createTransport();
    expect(transport).toBeInstanceOf(MemoryTransport);
    expect(transport.provider).toBe("memory");
  });

  it("throws for unknown provider", () => {
    process.env.CLOUD_PROVIDER = "convex";
    expect(() => createTransport()).toThrow("Unknown CLOUD_PROVIDER");
  });
});
