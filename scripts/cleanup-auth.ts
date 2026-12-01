
import "dotenv/config";

import {
  PrismaPg,
} from "@prisma/adapter-pg";

import {
  PrismaClient,
} from "../src/generated/prisma/client";

async function main() {
  const databaseUrl =
    process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not configured."
    );
  }

  const db = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: databaseUrl,
    }),
  });

  const now = new Date();

  try {
    const result = await db.$transaction(
      async (tx) => {
        const expiredSessions =
          await tx.session.deleteMany({
            where: {
              expiresAt: {
                lte: now,
              },
            },
          });

        const revokedSessions =
          await tx.$executeRaw`
            DELETE FROM "Session" AS s
            USING "User" AS u
            WHERE s."userId" = u."id"
              AND s."authVersion" <>
                  u."authVersion"
          `;

        const expiredRateLimits =
          await tx.authRateLimit.deleteMany({
            where: {
              expiresAt: {
                lte: now,
              },
            },
          });

        return {
          expiredSessions:
            expiredSessions.count,

          revokedSessions,

          expiredRateLimits:
            expiredRateLimits.count,
        };
      }
    );

    console.log(
      "Authentication cleanup completed."
    );

    console.table(result);
  } finally {
    await db.$disconnect();
  }
}

main().catch(() => {
  console.error(
    "Authentication cleanup failed."
  );

  process.exitCode = 1;
});
