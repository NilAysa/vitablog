
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  moderationSchema,
  moderationOperations,
  categoryActionSchema,
  adminStatusFilterSchema,
} from "../src/lib/admin-validation";

import {
  canTransitionArticle,
} from "../src/lib/permissions";

const validId =
  "10000000-0000-4000-8000-000000000001";

const validModeration = {
  articleId: validId,
  version: "2",
  intent: "approve",
  reason: "",
};

describe("Moderation validation", () => {
  it("accepts approval without a reason", () => {
    expect(
      moderationSchema.safeParse(
        validModeration
      ).success
    ).toBe(true);
  });

  it("accepts restoration without a reason", () => {
    expect(
      moderationSchema.safeParse({
        ...validModeration,
        intent: "restore",
      }).success
    ).toBe(true);
  });

  it.each(["reject", "hide"])(
    "requires a reason for %s",
    (intent) => {
      expect(
        moderationSchema.safeParse({
          ...validModeration,
          intent,
          reason: "",
        }).success
      ).toBe(false);
    }
  );

  it.each(["reject", "hide"])(
    "rejects whitespace-only reasons for %s",
    (intent) => {
      expect(
        moderationSchema.safeParse({
          ...validModeration,
          intent,
          reason: "   ",
        }).success
      ).toBe(false);
    }
  );

  it("accepts rejection with a valid reason", () => {
    expect(
      moderationSchema.safeParse({
        ...validModeration,
        intent: "reject",
        reason: "Potrebna je dorada sadržaja.",
      }).success
    ).toBe(true);
  });

  it("rejects excessively long reasons", () => {
    expect(
      moderationSchema.safeParse({
        ...validModeration,
        reason: "a".repeat(2001),
      }).success
    ).toBe(false);
  });

  it.each([
    "edit",
    "delete",
    "withdraw",
    "returnToDraft",
    "publish",
  ])("rejects unsupported operation %s", (intent) => {
    expect(
      moderationSchema.safeParse({
        ...validModeration,
        intent,
      }).success
    ).toBe(false);
  });

  it("rejects invalid article identifiers", () => {
    expect(
      moderationSchema.safeParse({
        ...validModeration,
        articleId: "invalid-id",
      }).success
    ).toBe(false);
  });

  it("rejects invalid article versions", () => {
    expect(
      moderationSchema.safeParse({
        ...validModeration,
        version: "-1",
      }).success
    ).toBe(false);
  });

  it("ignores forged moderator identity", () => {
    const result = moderationSchema.parse({
      ...validModeration,
      adminId: "another-admin",
      role: "ADMIN",
      status: "PUBLISHED",
      body: "Unauthorized modification",
    });

    expect(result).not.toHaveProperty("adminId");
    expect(result).not.toHaveProperty("role");
    expect(result).not.toHaveProperty("status");
    expect(result).not.toHaveProperty("body");
  });
});

describe("Moderation permission consistency", () => {
  it.each(
    Object.values(moderationOperations)
  )("allows the configured admin operation", (operation) => {
    expect(
      canTransitionArticle(
        "ADMIN",
        operation.from,
        operation.to,
        false
      )
    ).toBe(true);
  });

  it.each([
    "READER",
    "AUTHOR",
  ] as const)(
    "prevents %s from approving a pending article",
    (role) => {
      expect(
        canTransitionArticle(
          role,
          "PENDING",
          "PUBLISHED",
          true
        )
      ).toBe(false);
    }
  );
});

describe("Category validation", () => {
  const validCategory = {
    intent: "create",
    name: "Mentalno zdravlje",
    description: "Emocionalno blagostanje.",
  };

  it("accepts a valid category", () => {
    expect(
      categoryActionSchema.safeParse(
        validCategory
      ).success
    ).toBe(true);
  });

  it("rejects an empty category name", () => {
    expect(
      categoryActionSchema.safeParse({
        ...validCategory,
        name: "   ",
      }).success
    ).toBe(false);
  });

  it("rejects excessively long names", () => {
    expect(
      categoryActionSchema.safeParse({
        ...validCategory,
        name: "a".repeat(81),
      }).success
    ).toBe(false);
  });

  it("rejects excessively long descriptions", () => {
    expect(
      categoryActionSchema.safeParse({
        ...validCategory,
        description: "a".repeat(501),
      }).success
    ).toBe(false);
  });

  it("rejects category deletion", () => {
    expect(
      categoryActionSchema.safeParse({
        intent: "delete",
        categoryId: validId,
      }).success
    ).toBe(false);
  });

  it.each(["activate", "deactivate"])(
    "accepts the %s operation",
    (intent) => {
      expect(
        categoryActionSchema.safeParse({
          intent,
          categoryId: validId,
          updatedAt: new Date().toISOString(),
        }).success
      ).toBe(true);
    }
  );

  it("rejects an invalid concurrency timestamp", () => {
    expect(
      categoryActionSchema.safeParse({
        intent: "deactivate",
        categoryId: validId,
        updatedAt: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects invalid category identifiers", () => {
    expect(
      categoryActionSchema.safeParse({
        intent: "deactivate",
        categoryId: "invalid",
        updatedAt: new Date().toISOString(),
      }).success
    ).toBe(false);
  });
});

describe("Admin status filter", () => {
  it("defaults to pending articles", () => {
    expect(
      adminStatusFilterSchema.parse(undefined)
    ).toBe("PENDING");
  });

  it("rejects unsupported status filters", () => {
    expect(
      adminStatusFilterSchema.safeParse(
        "PRIVATE"
      ).success
    ).toBe(false);
  });
});

describe("Administrative status restrictions", () => {
  it("does not accept the DRAFT filter", () => {
    expect(
      adminStatusFilterSchema.safeParse("DRAFT").success
    ).toBe(false);
  });

  it.each([
    "ALL",
    "PENDING",
    "PUBLISHED",
    "REJECTED",
    "WITHDRAWN",
    "HIDDEN",
  ])("accepts the %s filter", (status) => {
    expect(
      adminStatusFilterSchema.safeParse(status).success
    ).toBe(true);
  });
});