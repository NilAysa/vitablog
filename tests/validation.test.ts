// testiranje validacije


import { describe, expect, it } from "vitest";

import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  displayNameSchema,
  passwordSchema,
} from "../src/lib/validation";

const validRegistration = {
  displayName: "Test User",
  email: "test@example.com",
  password: "A long test password 123",
  confirmPassword: "A long test password 123",
  role: "READER",
};

describe("Registration validation", () => {
  it("allows READER registration", () => {
    expect(
      registerSchema.safeParse(validRegistration).success
    ).toBe(true);
  });

  it("allows AUTHOR registration", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        role: "AUTHOR",
      }).success
    ).toBe(true);
  });

  it("prevents ADMIN registration", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        role: "ADMIN",
      }).success
    ).toBe(false);
  });

  it("rejects unknown roles", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        role: "SUPERADMIN",
      }).success
    ).toBe(false);
  });

  it("rejects invalid email addresses", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        email: "invalid-email",
      }).success
    ).toBe(false);
  });

  it("normalizes email addresses", () => {
    const result = registerSchema.parse({
      ...validRegistration,
      email: " Test@Example.com ",
    });

    expect(result.email).toBe("test@example.com");
  });

  it("rejects mismatched passwords", () => {
    expect(
      registerSchema.safeParse({
        ...validRegistration,
        confirmPassword: "Different password 123",
      }).success
    ).toBe(false);
  });

  it("does not accept client-supplied identity fields", () => {
    const result = registerSchema.parse({
      ...validRegistration,
      id: "client-controlled-id",
      authVersion: 99,
      passwordHash: "client-controlled-hash",
    });

    expect(result).not.toHaveProperty("id");
    expect(result).not.toHaveProperty("authVersion");
    expect(result).not.toHaveProperty("passwordHash");
  });
});

describe("Password validation", () => {
  it("rejects passwords shorter than 15 characters", () => {
    expect(
      passwordSchema.safeParse("short123").success
    ).toBe(false);
  });

  it("rejects excessively long passwords", () => {
    expect(
      passwordSchema.safeParse("a".repeat(129)).success
    ).toBe(false);
  });

  it("does not trim password whitespace", () => {
    const password = "  My example password  ";

    expect(passwordSchema.parse(password)).toBe(password);
  });

  it("rejects empty login passwords", () => {
    expect(
      loginSchema.safeParse({
        email: "test@example.com",
        password: "",
      }).success
    ).toBe(false);
  });

  it("rejects an unchanged password", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: validRegistration.password,
        newPassword: validRegistration.password,
        confirmPassword: validRegistration.password,
      }).success
    ).toBe(false);
  });
});

describe("Display name validation", () => {
  it("rejects empty display names", () => {
    expect(
      displayNameSchema.safeParse("   ").success
    ).toBe(false);
  });

  it("rejects excessively long display names", () => {
    expect(
      displayNameSchema.safeParse("a".repeat(81)).success
    ).toBe(false);
  });

  it("rejects control characters", () => {
    expect(
      displayNameSchema.safeParse("Test\u0000User").success
    ).toBe(false);
  });
});
