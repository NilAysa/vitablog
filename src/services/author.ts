
import "server-only";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { articleIdSchema } from "@/lib/catalog-validation";

export const AUTHOR_PAGE_SIZE = 12;

export async function getAuthorArticles(page: number) {
  const user = await requireRole("AUTHOR");

  const where = {
    authorId: user.id,
  };

  const [articles, total] = await db.$transaction([
    db.article.findMany({
      where,

      select: {
        id: true,
        title: true,
        status: true,
        updatedAt: true,
        everSubmitted: true,

        category: {
          select: {
            name: true,
          },
        },
      },

      orderBy: [
        { updatedAt: "desc" },
        { id: "asc" },
      ],

      skip: (page - 1) * AUTHOR_PAGE_SIZE,
      take: AUTHOR_PAGE_SIZE,
    }),

    db.article.count({ where }),
  ]);

  return {
    articles,
    total,
    totalPages: Math.ceil(
      total / AUTHOR_PAGE_SIZE
    ),
  };
}

export async function getAuthorArticle(id: string) {
  const user = await requireRole("AUTHOR");

  if (!articleIdSchema.safeParse(id).success) {
    return null;
  }

  return db.article.findFirst({
    where: {
      id,
      authorId: user.id,
    },

    select: {
      id: true,
      title: true,
      summary: true,
      body: true,
      categoryId: true,
      status: true,
      version: true,
      everSubmitted: true,
      createdAt: true,
      updatedAt: true,
      publishedAt: true,

      category: {
        select: {
          name: true,
          isActive: true,
        },
      },

      decisions: {
        select: {
          type: true,
          reason: true,
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "asc" },
        ],

        take: 1,
      },
    },
  });
}

export async function getAuthorCategories(
  currentCategoryId: string | null
) {
  await requireRole("AUTHOR");

  return db.category.findMany({
    where: {
      OR: [
        { isActive: true },

        ...(currentCategoryId
          ? [{ id: currentCategoryId }]
          : []),
      ],
    },

    select: {
      id: true,
      name: true,
      isActive: true,
    },

    orderBy: {
      name: "asc",
    },
  });
}
