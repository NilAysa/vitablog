
import { describe, expect, it } from "vitest";

import {
  canTransitionArticle,
  canEditArticle,
  canDeleteArticle,
  canReadFullArticle,
  canAdminReviewArticle,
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


describe("Administrator draft privacy", () => {
  it.each([true, false])(
    "denies drafts when everSubmitted is %s",
    (everSubmitted) => {
      expect(
        canAdminReviewArticle("DRAFT", everSubmitted)
      ).toBe(false);

      expect(
        canReadFullArticle(
          "ADMIN",
          "DRAFT",
          false,
          everSubmitted
        )
      ).toBe(false);
    }
  );

  it.each([
    "PENDING",
    "PUBLISHED",
    "REJECTED",
    "WITHDRAWN",
    "HIDDEN",
  ] as const)(
    "allows moderation access to submitted %s articles",
    (status) => {
      expect(
        canAdminReviewArticle(status, true)
      ).toBe(true);
    }
  );

  it("denies review access without submission history", () => {
    expect(
      canAdminReviewArticle("PENDING", false)
    ).toBe(false);
  });

  it("allows an author to read a previously submitted own draft", () => {
    expect(
      canReadFullArticle(
        "AUTHOR", "DRAFT", true, true
      )
    ).toBe(true);
  });

  it("prevents administrators from republishing withdrawn articles", () => {
    expect(
      canTransitionArticle(
        "ADMIN", "WITHDRAWN", "PUBLISHED", false
      )
    ).toBe(false);
  });

  it("allows administrators to restore hidden articles", () => {
    expect(
      canTransitionArticle(
        "ADMIN", "HIDDEN", "PUBLISHED", false
      )
    ).toBe(true);
  });
});
