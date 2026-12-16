import { afterEach, describe, expect, it, vi } from "vitest";

describe("getDb", () => {
  const previous = process.env.DATABASE_URL;

  afterEach(() => {
    if (previous === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = previous;
    }
    vi.resetModules();
  });

  it("throws when DATABASE_URL is not set", async () => {
    delete process.env.DATABASE_URL;
    vi.resetModules();
    const { getDb } = await import("../../src/infrastructure/db");
    expect(() => getDb()).toThrow("DATABASE_URL is not set");
  });
});
