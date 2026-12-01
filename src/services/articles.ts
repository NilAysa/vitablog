
import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

import {
  articleIdSchema,
  type CatalogFilters,
} from "@/lib/catalog-validation";

export const PAGE_SIZE = 12;

export const articleCardSelect = {
  id: true,
  title: true,
  summary: true,
  publishedAt: true,

  author: {
    select: {
      displayName: true,
    },
  },

  category: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.ArticleSelect;

export type ArticleCardData =
  Prisma.ArticleGetPayload<{
    select: typeof articleCardSelect;
  }>;

export async function getCatalogCategories() {
  return db.category.findMany({
    where: {
      OR: [
        { isActive: true },
        {
          articles: {
            some: {
              status: "PUBLISHED",
            },
          },
        },
      ],
    },
    select: {
      id: true,
      name: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getPublishedArticles(
  filters: CatalogFilters
) {
  const where: Prisma.ArticleWhereInput = {
    status: "PUBLISHED",

    ...(filters.q
      ? {
          title: {
            contains: filters.q.replace(
              /[\\%_]/g,
              "\\$&"
            ),
            mode: "insensitive" as const,
          },
        }
      : {}),

    ...(filters.category
      ? {
          categoryId: filters.category,
        }
      : {}),
  };

  const [articles, total] = await db.$transaction([
    db.article.findMany({
      where,
      select: articleCardSelect,
      orderBy: [
        { publishedAt: "desc" },
        { id: "asc" },
      ],
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),

    db.article.count({ where }),
  ]);

  return {
    articles,
    total,
    totalPages: Math.ceil(total / PAGE_SIZE),
  };
}

export async function getPublishedArticle(id: string) {
  if (!articleIdSchema.safeParse(id).success) {
    return null;
  }

  // Identity is always resolved on the server.
  const user = await getCurrentUser();

  if (!user) {
    const article = await db.article.findFirst({
      where: {
        id,
        status: "PUBLISHED",
      },
      select: articleCardSelect,
    });

    if (!article) {
      return null;
    }

    return {
      kind: "preview" as const,
      article,
    };
  }

  const article = await db.article.findFirst({
    where: {
      id,
      status: "PUBLISHED",
    },
    select: {
      ...articleCardSelect,
      body: true,
      savedBy: {
        where: {
          userId: user.id,
        },
        select: {
          articleId: true,
        },
        take: 1,
      },
    },
  });

  if (!article) {
    return null;
  }

  const { savedBy, ...articleData } = article;

  return {
    kind: "full" as const,
    article: articleData,
    isSaved: savedBy.length > 0,
  };
}
