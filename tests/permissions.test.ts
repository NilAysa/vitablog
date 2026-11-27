
import { describe, expect, it } from "vitest";

import {
  canTransitionArticle,
  canEditArticle,
  canDeleteArticle,
  canReadFullArticle,
} from "../src/lib/permissions";

describe("Article status transitions", () => {
  it("allows an author to submit their draft", () => {
    expect(
      canTransitionArticle(
        "AUTHOR", "DRAFT", "PENDING", true
      )
    ).toBe(true);
  });

  it("prevents an author from submitting another author's draft", () => {
    expect(
      canTransitionArticle(
        "AUTHOR", "DRAFT", "PENDING", false
      )
    ).toBe(false);
  });

  it("prevents an author from approving an article", () => {
    expect(
      canTransitionArticle(
        "AUTHOR", "PENDING", "PUBLISHED", true
      )
    ).toBe(false);
  });

  it("allows an administrator to approve a pending article", () => {
    expect(
      canTransitionArticle(
        "ADMIN", "PENDING", "PUBLISHED", false
      )
    ).toBe(true);
  });

  it("prevents an author from restoring a hidden article", () => {
    expect(
      canTransitionArticle(
        "AUTHOR", "HIDDEN", "PUBLISHED", true
      )
    ).toBe(false);
  });

  it("prevents a reader from changing article status", () => {
    expect(
      canTransitionArticle(
        "READER", "DRAFT", "PENDING", false
      )
    ).toBe(false);
  });
});

describe("Article editing and deletion", () => {
  it("allows editing an owned draft", () => {
    expect(
      canEditArticle("AUTHOR", "DRAFT", true)
    ).toBe(true);
  });

  it("prevents editing published articles", () => {
    expect(
      canEditArticle("AUTHOR", "PUBLISHED", true)
    ).toBe(false);
  });

  it("prevents an administrator from editing content", () => {
    expect(
      canEditArticle("ADMIN", "DRAFT", false)
    ).toBe(false);
  });

  it("prevents deletion of previously submitted drafts", () => {
    expect(
      canDeleteArticle("AUTHOR", "DRAFT", true, true)
    ).toBe(false);
  });

  it("allows deletion of an initial owned draft", () => {
    expect(
      canDeleteArticle("AUTHOR", "DRAFT", true, false)
    ).toBe(true);
  });
});

describe("Article visibility", () => {
  it("prevents public access to full article content", () => {
    expect(
      canReadFullArticle(null, "PUBLISHED", false, true)
    ).toBe(false);
  });

  it("allows readers to read published articles", () => {
    expect(
      canReadFullArticle("READER", "PUBLISHED", false, true)
    ).toBe(true);
  });

  it("prevents readers from reading hidden articles", () => {
    expect(
      canReadFullArticle("READER", "HIDDEN", false, true)
    ).toBe(false);
  });

  it("prevents administrators from reading initial drafts", () => {
    expect(
      canReadFullArticle("ADMIN", "DRAFT", false, false)
    ).toBe(false);
  });

  it("allows authors to read their own drafts", () => {
    expect(
      canReadFullArticle("AUTHOR", "DRAFT", true, false)
    ).toBe(true);
  });
});
