
import {
  test,
  expect,
} from "@playwright/test";

import { PrismaPg } from "@prisma/adapter-pg";

import {
  PrismaClient,
} from "../../src/generated/prisma/client";

import {
  E2E_ACCOUNTS,
  E2E_ARTICLES,
  E2E_DATABASE_URL,
  E2E_PASSWORD,
} from "./config";

import {
  login,
  fillRegistration,
  submitRegistration,
} from "./helpers";

const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: E2E_DATABASE_URL,
  }),
});

test.afterAll(async () => {
  await db.$disconnect();
});


/* ========================================
   PUBLIC ACCESS
   ======================================== */

test.describe("Public access", () => {
  test("public catalog excludes non-published articles", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByText(
        "E2E objavljeni članak",
        { exact: true }
      )
    ).toBeVisible();

    for (const title of [
      "E2E privatni nacrt",
      "E2E nacrt nakon odbijanja",
      "E2E članak na pregledu",
      "E2E skriveni članak",
      "E2E povučeni članak",
    ]) {
      await expect(
        page.getByText(title, { exact: true })
      ).toHaveCount(0);
    }
  });

  test("public response does not contain protected article body", async ({
    page,
  }) => {
    const response = await page.goto(
      `/articles/${E2E_ARTICLES.published}`
    );

    expect(response).not.toBeNull();

    expect(await response!.text()).not.toContain(
      "VB_E2E_PUBLISHED_BODY"
    );

    await expect(
      page.getByRole("heading", {
        name: "E2E objavljeni članak",
      })
    ).toBeVisible();

    await expect(
      page.getByText("Nastavite čitati")
    ).toBeVisible();
  });

  test("unauthenticated users cannot access protected dashboards", async ({
    page,
  }) => {
    for (const route of [
      "/saved",
      "/profile",
      "/author",
      "/admin",
      "/admin/categories",
    ]) {
      await page.goto(route);

      await expect(page).toHaveURL(
        /\/login(?:\?.*)?$/
      );
    }
  });
});


/* ========================================
   REGISTRATION
   ======================================== */

test.describe("Registration", () => {
  test("mismatching passwords do not create an account", async ({
    page,
  }) => {
    const email =
      "mismatch@e2e.vitablog.test";

    await fillRegistration(
      page,
      email,
      E2E_PASSWORD,
      `${E2E_PASSWORD}-different`
    );

    await submitRegistration(page);

    await expect(
      page.getByText(
        "Lozinke se ne podudaraju.",
        { exact: true }
      )
    ).toBeVisible();

    await expect(page).toHaveURL(
      /\/register$/
    );

    expect(
      await db.user.count({
        where: { email },
      })
    ).toBe(0);
  });

  test("duplicate email displays an error without modifying the account", async ({
    page,
  }) => {
    const email = E2E_ACCOUNTS.reader;

    const original =
      await db.user.findUniqueOrThrow({
        where: { email },

        select: {
          id: true,
          displayName: true,
          passwordHash: true,
          role: true,
        },
      });

    await fillRegistration(
      page,
      email.toUpperCase(),
      `${E2E_PASSWORD}-new`,
      `${E2E_PASSWORD}-new`
    );

    await submitRegistration(page);

    await expect(
      page.getByText(
        /Račun s ovom e-mail adresom već postoji/
      )
    ).toBeVisible();

    await expect(page).toHaveURL(
      /\/register$/
    );

    expect(
      await db.user.count({
        where: { email },
      })
    ).toBe(1);

    const current =
      await db.user.findUniqueOrThrow({
        where: { email },

        select: {
          id: true,
          displayName: true,
          passwordHash: true,
          role: true,
        },
      });

    expect(current).toEqual(original);
  });

  test("valid registration creates a reader account with a hashed password", async ({
    page,
  }) => {
    const email =
      "new-reader@e2e.vitablog.test";

    await fillRegistration(
      page,
      email,
      E2E_PASSWORD,
      E2E_PASSWORD
    );

    await submitRegistration(page);

    await expect(page).toHaveURL(
      /\/login\?registered=1$/
    );

    const user = await db.user.findUnique({
      where: { email },
    });

    expect(user).not.toBeNull();
    expect(user?.role).toBe("READER");

    expect(user?.passwordHash).not.toBe(
      E2E_PASSWORD
    );

    expect(
      user?.passwordHash.startsWith("$argon2id$")
    ).toBe(true);
  });
});


/* ========================================
   READER ACCESS AND SAVED ARTICLES
   ======================================== */

test.describe("Reader permissions", () => {
  test("authenticated reader can read published content and receives a protected cookie", async ({
    page,
    context,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.reader
    );

    await page.goto(
      `/articles/${E2E_ARTICLES.published}`
    );

    await expect(
      page.getByText(
        "VB_E2E_PUBLISHED_BODY",
        { exact: true }
      )
    ).toBeVisible();

    const cookies = await context.cookies();

    const session = cookies.find(
      (cookie) =>
        cookie.name === "vitablog_session"
    );

    expect(session).toBeDefined();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");
    expect(session?.path).toBe("/");

    const clientCookies = await page.evaluate(
      () => document.cookie
    );

    expect(clientCookies).not.toContain(
      "vitablog_session="
    );
  });

  test("reader cannot access author or administrator dashboards", async ({
    page,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.reader
    );

    for (const route of [
      "/author",
      "/admin",
      "/admin/categories",
    ]) {
      const response = await page.goto(route);

      expect(response).not.toBeNull();

      await expect(
        page.getByText(
          /404|stranica nije pronađena|not found/i
        ).first()
      ).toBeVisible();
    }
  });

  test("saved articles belong only to the current user", async ({
    page,
    browser,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.reader
    );

    await page.goto(
      `/articles/${E2E_ARTICLES.published}`
    );

    await page.getByRole("button", {
      name: "Sačuvaj članak",
      exact: true,
    }).click();

    await expect.poll(async () => {
      return db.savedArticle.count({
        where: {
          articleId: E2E_ARTICLES.published,

          user: {
            email: E2E_ACCOUNTS.reader,
          },
        },
      });
    }).toBe(1);

    await page.goto("/saved");

    await expect(
      page.getByText(
        "E2E objavljeni članak",
        { exact: true }
      )
    ).toBeVisible();

    const secondContext =
      await browser.newContext({
        baseURL: "http://127.0.0.1:3100",
      });

    try {
      const secondPage =
        await secondContext.newPage();

      await login(
        secondPage,
        E2E_ACCOUNTS.reader2
      );

      await secondPage.goto("/saved");

      await expect(
        secondPage.getByText(
          "E2E objavljeni članak",
          { exact: true }
        )
      ).toHaveCount(0);

      expect(
        await db.savedArticle.count({
          where: {
            user: {
              email: E2E_ACCOUNTS.reader2,
            },
          },
        })
      ).toBe(0);
    } finally {
      await secondContext.close();
    }

    await page.getByRole("button", {
      name: "Ukloni iz sačuvanih",
    }).click();

    await expect.poll(async () => {
      return db.savedArticle.count({
        where: {
          articleId: E2E_ARTICLES.published,

          user: {
            email: E2E_ACCOUNTS.reader,
          },
        },
      });
    }).toBe(0);
  });
});


/* ========================================
   AUTHOR PRIVACY
   ======================================== */

test.describe("Author permissions", () => {
  test("author cannot access another author's private article", async ({
    page,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.author2
    );

    const response = await page.goto(
      `/author/${E2E_ARTICLES.privateDraft}`
    );

    expect(response).not.toBeNull();

    expect(await response!.text()).not.toContain(
      "VB_E2E_PRIVATE_BODY"
    );

    await expect(
      page.getByText(
        /404|stranica nije pronađena|not found/i
      ).first()
    ).toBeVisible();
  });

  test("published article does not display obsolete moderation warnings", async ({
    page,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.author
    );

    await page.goto(
      `/author/${E2E_ARTICLES.published}`
    );

    await expect(
      page.getByText(
        "Članak je odobren i objavljen",
        { exact: true }
      )
    ).toBeVisible();

    await expect(
      page.getByText(
        "E2E raniji razlog skrivanja.",
        { exact: true }
      )
    ).toHaveCount(0);

    await expect(
      page.getByText(
        "Historija moderatorskih odluka",
        { exact: true }
      )
    ).toHaveCount(0);
  });
});


/* ========================================
   ADMINISTRATOR PRIVACY
   ======================================== */

test.describe("Administrator permissions", () => {
  test("administrator cannot access either initial or previously submitted drafts", async ({
    page,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.admin
    );

    await page.goto("/admin?status=ALL");

    await expect(
      page.locator(
        'select[name="status"] option[value="DRAFT"]'
      )
    ).toHaveCount(0);

    for (const title of [
      "E2E privatni nacrt",
      "E2E nacrt nakon odbijanja",
    ]) {
      await expect(
        page.getByText(title, { exact: true })
      ).toHaveCount(0);
    }

    const drafts = [
      {
        id: E2E_ARTICLES.privateDraft,
        marker: "VB_E2E_PRIVATE_BODY",
      },
      {
        id: E2E_ARTICLES.revisedDraft,
        marker: "VB_E2E_REVISED_PRIVATE_BODY",
      },
    ];

    for (const draft of drafts) {
      const response = await page.goto(
        `/admin/${draft.id}`
      );

      expect(response).not.toBeNull();

      expect(
        await response!.text()
      ).not.toContain(draft.marker);

      await expect(
        page.getByText(
          /404|stranica nije pronađena|not found/i
        ).first()
      ).toBeVisible();
    }
  });

  test("moderation history is restricted to individual articles", async ({
    page,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.admin
    );

    await page.goto("/admin");

    await expect(
      page.locator('a[href="/admin/history"]')
    ).toHaveCount(0);

    await page.goto(
      `/admin/${E2E_ARTICLES.published}`
    );

    const history = page.locator(
      ".moderation-history"
    );

    await expect(history).toBeVisible();

    await expect(
      history.locator(".decision-item")
    ).toHaveCount(3);

    await expect(
      history.getByText(
        "E2E raniji razlog skrivanja.",
        { exact: true }
      )
    ).toBeVisible();

    await expect(
      history.getByText(
        "Potrebna je dorada sadržaja.",
        { exact: true }
      )
    ).toHaveCount(0);
  });

  test("withdrawn articles are read-only for administrators", async ({
    page,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.admin
    );

    await page.goto(
      `/admin/${E2E_ARTICLES.withdrawn}`
    );

    await expect(
      page.getByText(
        "VB_E2E_WITHDRAWN_BODY",
        { exact: true }
      )
    ).toBeVisible();

    await expect(
      page.getByText(
        "U ovom statusu nije dostupna moderatorska operacija."
      )
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Ponovo objavi",
      })
    ).toHaveCount(0);
  });
});


test.describe("Article lifecycle", () => {
  test("category persists after saving, submitting and returning to draft", async ({
    page,
  }) => {
    await login(
      page,
      E2E_ACCOUNTS.author
    );

    await page.goto("/author");

    await page.getByRole("button", {
      name: "Novi članak",
    }).click();

    await expect(page).toHaveURL(
      /\/author\/[0-9a-f-]{36}$/
    );

    const articleId = new URL(
      page.url()
    ).pathname.split("/").pop()!;

    await page
      .locator('[name="title"]')
      .fill("E2E životni ciklus");

    await page
      .locator('[name="summary"]')
      .fill("Test ponovnog slanja nacrta.");

    await page
      .locator('[name="body"]')
      .fill("Sadržaj automatskog testnog članka.");

    const category = page.locator(
      'select[name="categoryId"]'
    );

    await category.selectOption({
      label: "Prehrana",
    });

    const categoryId = await category.inputValue();

    expect(categoryId).not.toBe("");

    async function getState() {
      return db.article.findUnique({
        where: { id: articleId },

        select: {
          status: true,
          categoryId: true,
          version: true,
          everSubmitted: true,
        },
      });
    }

    await page.getByRole("button", {
      name: "Sačuvaj nacrt",
      exact: true,
    }).click();

    await expect.poll(getState).toEqual({
      status: "DRAFT",
      categoryId,
      version: 1,
      everSubmitted: false,
    });

    const editor = page.locator(
      'form:has(input[name="title"])'
    );

    await expect(
      editor.locator('input[name="version"]')
    ).toHaveValue("1");

    await expect(category).toHaveValue(categoryId);

    await page.getByRole("button", {
      name: "Sačuvaj i pošalji na pregled",
    }).click();

    await expect.poll(getState).toEqual({
      status: "PENDING",
      categoryId,
      version: 2,
      everSubmitted: true,
    });

    page.once("dialog", (dialog) =>
      dialog.accept()
    );

    await page.getByRole("button", {
      name: "Povuci zahtjev za pregled",
    }).click();

    await expect.poll(getState).toEqual({
      status: "DRAFT",
      categoryId,
      version: 3,
      everSubmitted: true,
    });

    await expect(category).toHaveValue(categoryId);

    await expect(
      editor.locator('input[name="version"]')
    ).toHaveValue("3");

    await page.getByRole("button", {
      name: "Obriši nacrt",
    }).count().then((count) => {
      expect(count).toBe(0);
    });

    await page.getByRole("button", {
      name: "Sačuvaj nacrt",
      exact: true,
    }).click();

    await expect.poll(getState).toEqual({
      status: "DRAFT",
      categoryId,
      version: 4,
      everSubmitted: true,
    });

    await expect(
      editor.locator('input[name="version"]')
    ).toHaveValue("4");

    await expect(category).toHaveValue(categoryId);

    await page.getByRole("button", {
      name: "Sačuvaj i pošalji na pregled",
    }).click();

    await expect.poll(getState).toEqual({
      status: "PENDING",
      categoryId,
      version: 5,
      everSubmitted: true,
    });
  });

  test("moderation updates article status and preserves all previous decisions", async ({
    page,
  }) => {
    const articleId = E2E_ARTICLES.pending;

    await login(
      page,
      E2E_ACCOUNTS.admin
    );

    await page.goto(`/admin/${articleId}`);

    async function getStatus() {
      const article = await db.article.findUnique({
        where: { id: articleId },
        select: { status: true },
      });

      return article?.status;
    }

    page.once("dialog", (dialog) =>
      dialog.accept()
    );

    await page.getByRole("button", {
      name: "Odobri i objavi",
    }).click();

    await expect.poll(getStatus).toBe(
      "PUBLISHED"
    );

    expect(
      await db.moderationDecision.count({
        where: {
          articleId,
          type: "APPROVE",
        },
      })
    ).toBe(1);

    
// Wait for the updated moderation form.
const hideButton = page.getByRole("button", {
  name: "Sakrij članak",
  exact: true,
});

await expect(hideButton).toBeVisible();
await expect(hideButton).toBeEnabled();

const hideForm = page.locator(
  'form:has(input[name="intent"][value="hide"])'
);

// Verify that the form contains the current article version.
const publishedArticle = await db.article.findUniqueOrThrow({
  where: { id: articleId },
  select: { version: true },
});

await expect(
  hideForm.locator('input[name="version"]')
).toHaveValue(String(publishedArticle.version));

// Fill and verify the mandatory reason.
const reason = "E2E dodatna provjera sadržaja.";

const reasonInput = hideForm.locator(
  'textarea[name="reason"]'
);

await expect(reasonInput).toBeVisible();
await expect(reasonInput).toBeEditable();

await reasonInput.fill(reason);

await expect(reasonInput).toHaveValue(reason);

// Explicitly verify the confirmation dialog.
await Promise.all([
  page.waitForEvent("dialog", {
    timeout: 5000,
  }).then(async (dialog) => {
    await dialog.accept();
  }),

  hideButton.click(),
]);

// Verify the actual database state.
await expect.poll(getStatus).toBe("HIDDEN");


    page.once("dialog", (dialog) =>
      dialog.accept()
    );

    await page.getByRole("button", {
      name: "Ponovo objavi",
      exact: true,
    }).click();

    await expect.poll(getStatus).toBe(
      "PUBLISHED"
    );

    const decisions =
      await db.moderationDecision.findMany({
        where: { articleId },

        orderBy: {
          createdAt: "asc",
        },

        select: {
          type: true,
          reason: true,
          fromStatus: true,
          toStatus: true,
        },
      });

    expect(decisions).toEqual([
      {
        type: "APPROVE",
        reason: null,
        fromStatus: "PENDING",
        toStatus: "PUBLISHED",
      },
      {
        type: "HIDE",
        reason:
          "E2E dodatna provjera sadržaja.",
        fromStatus: "PUBLISHED",
        toStatus: "HIDDEN",
      },
      {
        type: "RESTORE",
        reason: null,
        fromStatus: "HIDDEN",
        toStatus: "PUBLISHED",
      },
    ]);

    await expect(
      page.locator(
        ".moderation-history .decision-item"
      )
    ).toHaveCount(3);
  });
});
