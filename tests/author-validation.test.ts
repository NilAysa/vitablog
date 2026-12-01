
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  articleDraftSchema,
  articleSubmissionSchema,
  articleVersionSchema,
  authorOperationSchema,
} from "../src/lib/author-validation";

import {
  pageParamSchema,
} from "../src/lib/catalog-validation";

const validId =
  "10000000-0000-4000-8000-000000000001";

const validDraft = {
  title: "Testni članak",
  summary: "Sažetak testnog članka.",
  body: "Sadržaj testnog članka.",
  categoryId: validId,
};

describe("Article draft validation", () => {
  it("accepts an empty draft", () => {
    expect(
      articleDraftSchema.safeParse({
        title: "",
        summary: "",
        body: "",
        categoryId: "",
      }).success
    ).toBe(true);
  });

  it("accepts a complete draft", () => {
    expect(
      articleDraftSchema.safeParse(
        validDraft
      ).success
    ).toBe(true);
  });

  it("rejects an excessively long title", () => {
    expect(
      articleDraftSchema.safeParse({
        ...validDraft,
        title: "a".repeat(181),
      }).success
    ).toBe(false);
  });

  it("rejects an excessively long summary", () => {
    expect(
      articleDraftSchema.safeParse({
        ...validDraft,
        summary: "a".repeat(501),
      }).success
    ).toBe(false);
  });

  it("rejects an excessively long article body", () => {
    expect(
      articleDraftSchema.safeParse({
        ...validDraft,
        body: "a".repeat(30001),
      }).success
    ).toBe(false);
  });

  it("rejects invalid category identifiers", () => {
    expect(
      articleDraftSchema.safeParse({
        ...validDraft,
        categoryId: "invalid-id",
      }).success
    ).toBe(false);
  });

  it("rejects null characters", () => {
    expect(
      articleDraftSchema.safeParse({
        ...validDraft,
        body: "Text\u0000",
      }).success
    ).toBe(false);
  });
});

describe("Article submission validation", () => {
  it("accepts a complete article", () => {
    expect(
      articleSubmissionSchema.safeParse(
        validDraft
      ).success
    ).toBe(true);
  });

  it.each([
    "title",
    "summary",
    "body",
    "categoryId",
  ])("rejects an empty %s", (field) => {
    expect(
      articleSubmissionSchema.safeParse({
        ...validDraft,
        [field]: "",
      }).success
    ).toBe(false);
  });

  it("rejects whitespace-only content", () => {
    expect(
      articleSubmissionSchema.safeParse({
        ...validDraft,
        body: "   \n   ",
      }).success
    ).toBe(false);
  });
});

describe("Article operation validation", () => {
  it.each([
    "save",
    "submit",
    "returnToDraft",
    "withdraw",
    "republish",
    "delete",
  ])("accepts the %s operation", (intent) => {
    expect(
      authorOperationSchema.safeParse({
        articleId: validId,
        version: "0",
        intent,
      }).success
    ).toBe(true);
  });

  it.each([
    "approve",
    "reject",
    "hide",
    "restore",
    "publish",
  ])("rejects unauthorized operation %s", (intent) => {
    expect(
      authorOperationSchema.safeParse({
        articleId: validId,
        version: "0",
        intent,
      }).success
    ).toBe(false);
  });

  it("ignores forged ownership and role fields", () => {
    const result = authorOperationSchema.parse({
      articleId: validId,
      version: "0",
      intent: "save",
      authorId: "another-user",
      role: "ADMIN",
      status: "PUBLISHED",
      everSubmitted: false,
    });

    expect(result).not.toHaveProperty("authorId");
    expect(result).not.toHaveProperty("role");
    expect(result).not.toHaveProperty("status");
    expect(result).not.toHaveProperty("everSubmitted");
  });
});

describe("Article version validation", () => {
  it("accepts version zero", () => {
    expect(
      articleVersionSchema.parse("0")
    ).toBe(0);
  });

  it("accepts a positive version", () => {
    expect(
      articleVersionSchema.parse("12")
    ).toBe(12);
  });

  it.each([
    "-1",
    "1.5",
    "",
    "abc",
    "2147483647",
  ])("rejects invalid version %s", (version) => {
    expect(
      articleVersionSchema.safeParse(
        version
      ).success
    ).toBe(false);
  });
});

describe("Page parameter validation", () => {
  it("defaults to the first page", () => {
    expect(
      pageParamSchema.parse(undefined)
    ).toBe(1);
  });

  it("accepts a valid page", () => {
    expect(
      pageParamSchema.parse("2")
    ).toBe(2);
  });

  it.each([
    "0",
    "-1",
    "1.5",
    "1001",
    "",
  ])("rejects invalid page %s", (page) => {
    expect(
      pageParamSchema.safeParse(page).success
    ).toBe(false);
  });

  it("rejects repeated page parameters", () => {
    expect(
      pageParamSchema.safeParse(["1", "2"])
        .success
    ).toBe(false);
  });
});
