export const E2E_BASE_URL =
  "http://127.0.0.1:3100";

export const E2E_DATABASE_URL =
  "postgresql://vitablog_e2e:local_e2e_only_password@127.0.0.1:5434/vitablog_e2e?schema=public";

export const E2E_APP_DATABASE_URL =
  "postgresql://vitablog_app:local_e2e_app_only_password@127.0.0.1:5434/vitablog_e2e?schema=public";
// Isključivo lokalni testni računi.
export const E2E_PASSWORD =
  "VitaBlog-E2E-Test-2026!";

export const E2E_ACCOUNTS = {
  reader: "reader@e2e.vitablog.test",
  reader2: "reader2@e2e.vitablog.test",
  author: "author@e2e.vitablog.test",
  author2: "author2@e2e.vitablog.test",
  admin: "admin@e2e.vitablog.test",
} as const;

export const E2E_ARTICLES = {
  published:
    "30000000-0000-4000-8000-000000000001",

  privateDraft:
    "30000000-0000-4000-8000-000000000002",

  revisedDraft:
    "30000000-0000-4000-8000-000000000003",

  pending:
    "30000000-0000-4000-8000-000000000004",

  hidden:
    "30000000-0000-4000-8000-000000000005",

  withdrawn:
    "30000000-0000-4000-8000-000000000006",
} as const;