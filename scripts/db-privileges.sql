
\set ON_ERROR_STOP on

BEGIN;

-- Create a dedicated application database role.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_roles
        WHERE rolname = 'vitablog_app'
    ) THEN
        CREATE ROLE vitablog_app
            LOGIN
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOREPLICATION
            NOBYPASSRLS
            NOINHERIT;
    END IF;
END
$$;

ALTER ROLE vitablog_app
    LOGIN
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOREPLICATION
    NOBYPASSRLS
    NOINHERIT;

-- Restrict access to the current database.

SELECT format(
    'REVOKE ALL PRIVILEGES ON DATABASE %I FROM PUBLIC',
    current_database()
)
\gexec

SELECT format(
    'GRANT CONNECT ON DATABASE %I TO vitablog_app',
    current_database()
)
\gexec

-- Prevent the application from creating database objects.

REVOKE ALL PRIVILEGES
ON SCHEMA public
FROM PUBLIC, vitablog_app;

GRANT USAGE
ON SCHEMA public
TO vitablog_app;

-- Remove broad table-level permissions.

REVOKE ALL PRIVILEGES
ON ALL TABLES IN SCHEMA public
FROM PUBLIC, vitablog_app;

REVOKE ALL PRIVILEGES
ON ALL SEQUENCES IN SCHEMA public
FROM PUBLIC, vitablog_app;

-- User accounts.

GRANT SELECT, INSERT
ON TABLE public."User"
TO vitablog_app;

GRANT UPDATE (
    "displayName",
    "passwordHash",
    "role",
    "authVersion",
    "updatedAt"
)
ON TABLE public."User"
TO vitablog_app;

-- Articles.

GRANT SELECT, INSERT, DELETE
ON TABLE public."Article"
TO vitablog_app;

GRANT UPDATE (
    "title",
    "summary",
    "body",
    "categoryId",
    "status",
    "everSubmitted",
    "version",
    "publishedAt",
    "updatedAt"
)
ON TABLE public."Article"
TO vitablog_app;

-- Categories.

GRANT SELECT, INSERT
ON TABLE public."Category"
TO vitablog_app;

GRANT UPDATE (
    "name",
    "description",
    "isActive",
    "updatedAt"
)
ON TABLE public."Category"
TO vitablog_app;

-- Private saved article collections.

GRANT SELECT, INSERT, DELETE
ON TABLE public."SavedArticle"
TO vitablog_app;

-- Authentication sessions.

GRANT SELECT, INSERT, DELETE
ON TABLE public."Session"
TO vitablog_app;

-- Authentication rate limiting.

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public."AuthRateLimit"
TO vitablog_app;

-- Append-only moderation history.

GRANT SELECT, INSERT
ON TABLE public."ModerationDecision"
TO vitablog_app;

COMMIT;
