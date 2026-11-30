// testiranje lozinki


import { describe, expect, it } from "vitest";

import {
  hashPassword,
  verifyPassword,
} from "../src/lib/password";

const password = "A long example password 123";

describe("Password security", () => {
  it("uses Argon2id for password hashing", async () => {
    const hash = await hashPassword(password);

    expect(hash).toMatch(/^\$argon2id\$/);
    expect(hash).not.toBe(password);
  });

  it("verifies a correct password", async () => {
    const hash = await hashPassword(password);

    expect(
      await verifyPassword(hash, password)
    ).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword(password);

    expect(
      await verifyPassword(hash, "Incorrect password")
    ).toBe(false);
  });

  it("generates different hashes for the same password", async () => {
    const first = await hashPassword(password);
    const second = await hashPassword(password);

    expect(first).not.toBe(second);
  });

  it("rejects an invalid password hash", async () => {
    expect(
      await verifyPassword("invalid-hash", password)
    ).toBe(false);
  });
});
