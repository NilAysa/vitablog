
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  articleIdSchema,
  catalogFilterSchema,
  savedArticleSchema,
  catalogHref,
} from "../src/lib/catalog-validation";

const validId =
  "10000000-0000-4000-8000-000000000001";

describe("Catalog validation", () => {
  it("uses safe defaults", () => {
    expect(
      catalogFilterSchema.parse({})
    ).toEqual({
      q: "",
      category: "",
      page: 1,
    });
  });

  it("trims the search term", () => {
    const result = catalogFilterSchema.parse({
      q: "  prehrana  ",
    });

    expect(result.q).toBe("prehrana");
  });

  it("accepts a valid category identifier", () => {
    expect(
      catalogFilterSchema.safeParse({
        category: validId,
      }).success
    ).toBe(true);
  });

  it("rejects invalid category identifiers", () => {
    expect(
      catalogFilterSchema.safeParse({
        category: "invalid-id",
      }).success
    ).toBe(false);
  });

  it("rejects excessively long search terms", () => {
    expect(
      catalogFilterSchema.safeParse({
        q: "a".repeat(101),
      }).success
    ).toBe(false);
  });

  it("rejects negative page numbers", () => {
    expect(
      catalogFilterSchema.safeParse({
        page: "-1",
      }).success
    ).toBe(false);
  });

  it("rejects excessively large page numbers", () => {
    expect(
      catalogFilterSchema.safeParse({
        page: "1001",
      }).success
    ).toBe(false);
  });

  it("rejects fractional page numbers", () => {
    expect(
      catalogFilterSchema.safeParse({
        page: "1.5",
      }).success
    ).toBe(false);
  });

  it("rejects repeated search parameters", () => {
    expect(
      catalogFilterSchema.safeParse({
        q: ["first", "second"],
      }).success
    ).toBe(false);
  });

  it("encodes search terms in internal links", () => {
    const href = catalogHref({
      q: "san & odmor",
      category: "",
      page: 1,
    });

    expect(href).toBe("/?q=san+%26+odmor");
  });
});

describe("Saved article validation", () => {
  it("accepts a valid article identifier", () => {
    expect(
      articleIdSchema.safeParse(validId).success
    ).toBe(true);
  });

  it("accepts a save operation", () => {
    expect(
      savedArticleSchema.safeParse({
        articleId: validId,
        intent: "save",
      }).success
    ).toBe(true);
  });

  it("accepts a remove operation", () => {
    expect(
      savedArticleSchema.safeParse({
        articleId: validId,
        intent: "remove",
      }).success
    ).toBe(true);
  });

  it("rejects unsupported operations", () => {
    expect(
      savedArticleSchema.safeParse({
        articleId: validId,
        intent: "publish",
      }).success
    ).toBe(false);
  });

  it("rejects invalid article identifiers", () => {
    expect(
      savedArticleSchema.safeParse({
        articleId: "invalid-id",
        intent: "save",
      }).success
    ).toBe(false);
  });

  it("ignores client-supplied ownership fields", () => {
    const result = savedArticleSchema.parse({
      articleId: validId,
      intent: "save",
      userId: "another-user",
      role: "ADMIN",
    });

    expect(result).not.toHaveProperty("userId");
    expect(result).not.toHaveProperty("role");
  });
});
