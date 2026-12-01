
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "@node-rs/argon2";

import {
  PrismaClient,
  type Role,
} from "../src/generated/prisma/client";

import {
  E2E_DATABASE_URL,
  E2E_ACCOUNTS,
  E2E_PASSWORD,
  E2E_ARTICLES,
} from "../tests/e2e/config";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "E2E seed cannot run in production."
    );
  }

  // Never use DATABASE_URL from the development .env.
  const adapter = new PrismaPg({
    connectionString: E2E_DATABASE_URL,
  });

  const db = new PrismaClient({ adapter });

  try {
    const database = await db.$queryRaw<
      { database: string; username: string }[]
    >`
      SELECT
        current_database() AS database,
        current_user AS username
    `;

    if (
      database[0]?.database !== "vitablog_e2e" ||
      database[0]?.username !== "vitablog_e2e"
    ) {
      throw new Error(
        "Unexpected database. E2E reset aborted."
      );
    }

    const passwordHash = await hash(
      E2E_PASSWORD,
      {
        algorithm: 2,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
        outputLen: 32,
      }
    );

    await db.$transaction(async (tx) => {
      // Reset ONLY the isolated E2E database.
      await tx.savedArticle.deleteMany();
      await tx.moderationDecision.deleteMany();
      await tx.article.deleteMany();
      await tx.category.deleteMany();
      await tx.session.deleteMany();
      await tx.authRateLimit.deleteMany();
      await tx.user.deleteMany();

      async function createUser(
        email: string,
        displayName: string,
        role: Role
      ) {
        return tx.user.create({
          data: {
            email,
            displayName,
            passwordHash,
            role,
          },
        });
      }

      const author = await createUser(
        E2E_ACCOUNTS.author,
        "E2E Author 1",
        "AUTHOR"
      );

      const author2 = await createUser(
        E2E_ACCOUNTS.author2,
        "E2E Author 2",
        "AUTHOR"
      );

      await createUser(
        E2E_ACCOUNTS.reader,
        "E2E Reader 1",
        "READER"
      );

      await createUser(
        E2E_ACCOUNTS.reader2,
        "E2E Reader 2",
        "READER"
      );

      const admin = await createUser(
        E2E_ACCOUNTS.admin,
        "E2E Administrator",
        "ADMIN"
      );

      const category = await tx.category.create({
        data: {
          name: "Prehrana",
          description:
            "Testna kategorija za E2E provjere.",
          isActive: true,
        },
      });

      const common = {
        categoryId: category.id,
        summary: "Sažetak testnog članka.",
      };

      const publishedAt = new Date(
        Date.now() - 24 * 60 * 60 * 1000
      );

      await tx.article.createMany({
        data: [
          {
            ...common,
            id: E2E_ARTICLES.published,
            authorId: author.id,
            title: "E2E objavljeni članak",
            body: "VB_E2E_PUBLISHED_BODY",
            status: "PUBLISHED",
            everSubmitted: true,
            version: 4,
            publishedAt,
          },
          {
            ...common,
            id: E2E_ARTICLES.privateDraft,
            authorId: author.id,
            title: "E2E privatni nacrt",
            body: "VB_E2E_PRIVATE_BODY",
            status: "DRAFT",
            everSubmitted: false,
            version: 0,
          },
          {
            ...common,
            id: E2E_ARTICLES.revisedDraft,
            authorId: author.id,
            title: "E2E nacrt nakon odbijanja",
            body: "VB_E2E_REVISED_PRIVATE_BODY",
            status: "DRAFT",
            everSubmitted: true,
            version: 3,
          },
          {
            ...common,
            id: E2E_ARTICLES.pending,
            authorId: author2.id,
            title: "E2E članak na pregledu",
            body: "VB_E2E_PENDING_BODY",
            status: "PENDING",
            everSubmitted: true,
            version: 1,
          },
          {
            ...common,
            id: E2E_ARTICLES.hidden,
            authorId: author.id,
            title: "E2E skriveni članak",
            body: "VB_E2E_HIDDEN_BODY",
            status: "HIDDEN",
            everSubmitted: true,
            version: 3,
            publishedAt,
          },
          {
            ...common,
            id: E2E_ARTICLES.withdrawn,
            authorId: author2.id,
            title: "E2E povučeni članak",
            body: "VB_E2E_WITHDRAWN_BODY",
            status: "WITHDRAWN",
            everSubmitted: true,
            version: 3,
            publishedAt,
          },
        ],
      });

      const previousTime = new Date(
        publishedAt.getTime() + 60_000
      );

      const latestTime = new Date(
        publishedAt.getTime() + 120_000
      );

      await tx.moderationDecision.createMany({
        data: [
          {
            articleId: E2E_ARTICLES.published,
            adminId: admin.id,
            type: "APPROVE",
            fromStatus: "PENDING",
            toStatus: "PUBLISHED",
            createdAt: publishedAt,
          },
          {
            articleId: E2E_ARTICLES.published,
            adminId: admin.id,
            type: "HIDE",
            fromStatus: "PUBLISHED",
            toStatus: "HIDDEN",
            reason: "E2E raniji razlog skrivanja.",
            createdAt: previousTime,
          },
          {
            articleId: E2E_ARTICLES.published,
            adminId: admin.id,
            type: "RESTORE",
            fromStatus: "HIDDEN",
            toStatus: "PUBLISHED",
            createdAt: latestTime,
          },
          {
            articleId: E2E_ARTICLES.revisedDraft,
            adminId: admin.id,
            type: "REJECT",
            fromStatus: "PENDING",
            toStatus: "REJECTED",
            reason: "Potrebna je dorada sadržaja.",
            createdAt: previousTime,
          },
          {
            articleId: E2E_ARTICLES.hidden,
            adminId: admin.id,
            type: "APPROVE",
            fromStatus: "PENDING",
            toStatus: "PUBLISHED",
            createdAt: publishedAt,
          },
          {
            articleId: E2E_ARTICLES.hidden,
            adminId: admin.id,
            type: "HIDE",
            fromStatus: "PUBLISHED",
            toStatus: "HIDDEN",
            reason: "Potrebna je dodatna provjera.",
            createdAt: previousTime,
          },
          {
            articleId: E2E_ARTICLES.withdrawn,
            adminId: admin.id,
            type: "APPROVE",
            fromStatus: "PENDING",
            toStatus: "PUBLISHED",
            createdAt: publishedAt,
          },
        ],
      });
    });

    console.log(
      "Isolated E2E database prepared successfully."
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("E2E seed failed.", error);
  process.exitCode = 1;
});
