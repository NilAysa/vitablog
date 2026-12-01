
import "server-only";

import {
  randomBytes,
  createHash,
} from "node:crypto";

import { cookies } from "next/headers";

import type {
  Prisma,
  Role,
} from "@/generated/prisma/client";

import { db } from "@/lib/db";
import { getAppOrigin } from "@/lib/security";

const SESSION_DURATION_SECONDS =
  24 * 60 * 60;

type AuthenticatedUser = {
  id: string;
  role: Role;
  authVersion: number;
};

function isSecureCookie(): boolean {
  return getAppOrigin().startsWith("https://");
}

function getSessionCookieName(): string {
  return isSecureCookie()
    ? "__Host-vitablog_session"
    : "vitablog_session";
}

function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

async function readSessionToken():
  Promise<string | null> {
  const cookieStore = await cookies();

  const token = cookieStore.get(
    getSessionCookieName()
  )?.value;

  if (
    !token ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return null;
  }

  return token;
}


/* ========================================
   SESSION CREATION
   ======================================== */

export async function createSession(
  userId: string,
  authVersion: number
): Promise<boolean> {
  const token = generateToken();
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() +
    SESSION_DURATION_SECONDS * 1000
  );

  const created = await db.$transaction(
    async (tx) => {
      const accounts = await tx.$queryRaw<
        { id: string }[]
      >`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${userId}::uuid
          AND "authVersion" = ${authVersion}
        FOR NO KEY UPDATE
      `;

      if (accounts.length !== 1) {
        return false;
      }

      await tx.session.create({
        data: {
          userId,
          tokenHash,
          authVersion,
          expiresAt,
        },
      });

      return true;
    },

    {
      isolationLevel: "ReadCommitted",
    }
  );

  if (!created) {
    return false;
  }

  const cookieStore = await cookies();

  cookieStore.set(
    getSessionCookieName(),
    token,
    {
      httpOnly: true,
      secure: isSecureCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
      expires: expiresAt,
    }
  );

  return true;
}


/* ========================================
   SESSION VALIDATION
   ======================================== */

export async function getCurrentSession() {
  const token = await readSessionToken();

  if (!token) {
    return null;
  }

  const session = await db.session.findFirst({
    where: {
      tokenHash: hashToken(token),

      expiresAt: {
        gt: new Date(),
      },
    },

    select: {
      id: true,
      authVersion: true,
      expiresAt: true,

      user: {
        select: {
          id: true,
          displayName: true,
          email: true,
          role: true,
          authVersion: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (
    session.authVersion !==
    session.user.authVersion
  ) {
    return null;
  }

  return session;
}


/* ========================================
   PROTECTED DATABASE MUTATIONS
   ======================================== */

export async function withActiveSession<T>(
  user: AuthenticatedUser,

  operation: (
    tx: Prisma.TransactionClient
  ) => Promise<T>
): Promise<T | null> {
  const token = await readSessionToken();

  if (!token) {
    return null;
  }

  const tokenHash = hashToken(token);

  return db.$transaction(
    async (tx) => {
      // Serialize mutations and revocations
      // belonging to the same user.

      const accounts = await tx.$queryRaw<
        { id: string }[]
      >`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${user.id}::uuid
          AND "authVersion" = ${user.authVersion}
          AND "role"::text = ${user.role}
        FOR NO KEY UPDATE
      `;

      if (accounts.length !== 1) {
        return null;
      }

      const session = await tx.session.findFirst({
        where: {
          tokenHash,
          userId: user.id,
          authVersion: user.authVersion,

          expiresAt: {
            gt: new Date(),
          },
        },

        select: {
          id: true,
        },
      });

      if (!session) {
        return null;
      }

      return operation(tx);
    },

    {
      isolationLevel: "ReadCommitted",
      maxWait: 5000,
      timeout: 10000,
    }
  );
}


/* ========================================
   COOKIE REMOVAL
   ======================================== */

export async function clearSessionCookie():
  Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(
    getSessionCookieName(),
    "",
    {
      httpOnly: true,
      secure: isSecureCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    }
  );
}


/* ========================================
   SESSION REVOCATION
   ======================================== */

export async function destroyCurrentSession():
  Promise<void> {
  const token = await readSessionToken();

  if (token) {
    const tokenHash = hashToken(token);

    await db.$transaction(
      async (tx) => {
        const session =
          await tx.session.findUnique({
            where: {
              tokenHash,
            },

            select: {
              userId: true,
            },
          });

        if (!session) {
          return;
        }

        // Use the same account lock as
        // withActiveSession.

        await tx.$queryRaw`
          SELECT "id"
          FROM "User"
          WHERE "id" = ${session.userId}::uuid
          FOR NO KEY UPDATE
        `;

        await tx.session.deleteMany({
          where: {
            tokenHash,
          },
        });
      },

      {
        isolationLevel: "ReadCommitted",
      }
    );
  }

  await clearSessionCookie();
}
