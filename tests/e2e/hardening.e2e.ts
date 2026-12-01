
import {
  test,
  expect,
} from "@playwright/test";

import { createHash } from "node:crypto";
import { Pool } from "pg";

import {
  E2E_ACCOUNTS,
  E2E_ARTICLES,
  E2E_BASE_URL,
  E2E_DATABASE_URL,
  E2E_APP_DATABASE_URL,
} from "./config";

import { login } from "./helpers";


/* ========================================
   SECURITY HEADERS AND CSP
   ======================================== */

test("security headers are present and CSP nonces change between responses", async ({
  page,
}) => {
  const first = await page.goto("/");

  expect(first).not.toBeNull();

  const firstHeaders = first!.headers();

  expect(
    firstHeaders["x-content-type-options"]
  ).toBe("nosniff");

  expect(
    firstHeaders["x-frame-options"]
  ).toBe("DENY");

  expect(
    firstHeaders["referrer-policy"]
  ).toBe("no-referrer");

  expect(
    firstHeaders["cache-control"]
  ).toContain("no-store");

  const firstCsp =
    firstHeaders["content-security-policy"];

  expect(firstCsp).toBeTruthy();

  expect(firstCsp).toContain(
    "frame-ancestors 'none'"
  );

  expect(firstCsp).toContain(
    "object-src 'none'"
  );

  expect(firstCsp).toContain(
    "form-action 'self'"
  );

  const scriptPolicy = firstCsp
    .split(";")
    .find((part) =>
      part.trim().startsWith("script-src ")
    );

  expect(scriptPolicy).toBeDefined();

  expect(scriptPolicy).toContain(
    "'strict-dynamic'"
  );

  expect(scriptPolicy).not.toContain(
    "'unsafe-inline'"
  );

  const firstNonce = firstCsp.match(
    /'nonce-([^']+)'/
  )?.[1];

  expect(firstNonce).toBeTruthy();

  const scriptNonces = await page
    .locator("script[nonce]")
    .evaluateAll((scripts) =>
      scripts.map(
        (script) =>
          (script as HTMLScriptElement).nonce
      )
    );

  expect(scriptNonces).toContain(firstNonce);

  const second = await page.reload();

  expect(second).not.toBeNull();

  const secondCsp =
    second!.headers()["content-security-policy"];

  const secondNonce = secondCsp.match(
    /'nonce-([^']+)'/
  )?.[1];

  expect(secondNonce).toBeTruthy();

  expect(secondNonce).not.toBe(firstNonce);
});


/* ========================================
   DATABASE LEAST PRIVILEGE
   ======================================== */

test("application database account cannot modify moderation history or delete users and categories", async () => {
  const pool = new Pool({
    connectionString: E2E_APP_DATABASE_URL,
  });

  try {
    const identity = await pool.query(`
      SELECT
        current_user AS username,
        rolsuper,
        rolcreatedb,
        rolcreaterole
      FROM pg_roles
      WHERE rolname = current_user
    `);

    expect(identity.rows[0]).toEqual({
      username: "vitablog_app",
      rolsuper: false,
      rolcreatedb: false,
      rolcreaterole: false,
    });

    await expect(
      pool.query(`
        SELECT COUNT(*)
        FROM "Article"
      `)
    ).resolves.toBeDefined();

    for (const query of [
      `DELETE FROM "ModerationDecision"
       WHERE FALSE`,

      `UPDATE "ModerationDecision"
       SET "reason" = 'Unauthorized'
       WHERE FALSE`,

      `DELETE FROM "User"
       WHERE FALSE`,

      `DELETE FROM "Category"
       WHERE FALSE`,

      `UPDATE "Article"
       SET "authorId" = "authorId"
       WHERE FALSE`,

      `UPDATE "User"
       SET "email" = "email"
       WHERE FALSE`,
    ]) {
      await expect(
        pool.query(query)
      ).rejects.toMatchObject({
        code: "42501",
      });
    }

    const schemaAccess = await pool.query(`
      SELECT has_schema_privilege(
        current_user,
        'public',
        'CREATE'
      ) AS allowed
    `);

    expect(
      schemaAccess.rows[0].allowed
    ).toBe(false);
  } finally {
    await pool.end();
  }
});


/* ========================================
   MODERATION DATA INTEGRITY
   ======================================== */

test("database rejects a moderation decision without its required reason", async () => {
  const pool = new Pool({
    connectionString: E2E_DATABASE_URL,
  });

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `
        SELECT "id"
        FROM "ModerationDecision"
        WHERE "articleId" = $1::uuid
          AND "type" = 'HIDE'
      `,
      [E2E_ARTICLES.published]
    );

    expect(existing.rowCount).toBeGreaterThan(0);

    await expect(
      client.query(
        `
          UPDATE "ModerationDecision"
          SET "reason" = NULL
          WHERE "articleId" = $1::uuid
            AND "type" = 'HIDE'
        `,
        [E2E_ARTICLES.published]
      )
    ).rejects.toMatchObject({
      code: "23514",
      constraint: "moderation_required_reason",
    });
  } finally {
    await client.query("ROLLBACK");
    client.release();
    await pool.end();
  }
});


/* ========================================
   SESSION REVOCATION
   ======================================== */

test("a revoked session token cannot be reused after logout", async ({
  page,
  context,
  browser,
}) => {
  await login(
    page,
    E2E_ACCOUNTS.reader
  );

  const sessionCookie = (
    await context.cookies()
  ).find(
    (cookie) =>
      cookie.name === "vitablog_session"
  );

  if (!sessionCookie) {
    throw new Error(
      "Expected session cookie is missing."
    );
  }

  await page.getByRole("button", {
    name: "Odjava",
    exact: true,
  }).click();

  await expect(page).toHaveURL(
    /\/login(?:\?.*)?$/
  );

  const pool = new Pool({
    connectionString: E2E_DATABASE_URL,
  });

  try {
    const tokenHash = createHash("sha256")
      .update(sessionCookie.value)
      .digest("hex");

    const session = await pool.query(
      `
        SELECT COUNT(*)::int AS total
        FROM "Session"
        WHERE "tokenHash" = $1
      `,
      [tokenHash]
    );

    expect(session.rows[0].total).toBe(0);
  } finally {
    await pool.end();
  }

  const replayContext =
    await browser.newContext({
      baseURL: E2E_BASE_URL,
    });

  try {
    await replayContext.addCookies([
      sessionCookie,
    ]);

    const replayPage =
      await replayContext.newPage();

    await replayPage.goto("/profile");

    await expect(replayPage).toHaveURL(
      /\/login(?:\?.*)?$/
    );
  } finally {
    await replayContext.close();
  }
});


/* ========================================
   SESSION EXPIRATION
   ======================================== */

test("expired sessions cannot access protected content", async ({
  page,
  context,
}) => {
  await login(
    page,
    E2E_ACCOUNTS.reader2
  );

  const sessionCookie = (
    await context.cookies()
  ).find(
    (cookie) =>
      cookie.name === "vitablog_session"
  );

  if (!sessionCookie) {
    throw new Error(
      "Expected session cookie is missing."
    );
  }

  const tokenHash = createHash("sha256")
    .update(sessionCookie.value)
    .digest("hex");

  const pool = new Pool({
    connectionString: E2E_DATABASE_URL,
  });

  try {
    const updated = await pool.query(
      `
        UPDATE "Session"
        SET "expiresAt" =
          CURRENT_TIMESTAMP - INTERVAL '1 minute'
        WHERE "tokenHash" = $1
      `,
      [tokenHash]
    );

    expect(updated.rowCount).toBe(1);
  } finally {
    await pool.end();
  }

  await page.goto("/profile");

  await expect(page).toHaveURL(
    /\/login(?:\?.*)?$/
  );

  await page.goto(
    `/articles/${E2E_ARTICLES.published}`
  );

  await expect(
    page.getByText(
      "VB_E2E_PUBLISHED_BODY",
      { exact: true }
    )
  ).toHaveCount(0);
});
