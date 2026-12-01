
import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import {
  ADMIN_ARTICLE_STATUSES,
  type AdminArticleStatus,
} from "@/lib/permissions";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { articleIdSchema } from "@/lib/catalog-validation";

export const ADMIN_PAGE_SIZE = 12;

export async function getAdminArticles(
  page: number,
  status: AdminArticleStatus | "ALL"
) {
  await requireRole("ADMIN");

  const where: Prisma.ArticleWhereInput = {
    everSubmitted: true,

    AND: [
      {
        status: {
          in: [...ADMIN_ARTICLE_STATUSES],
        },
      },

      ...(status === "ALL" ? [] : [{ status }]),
    ],
  };

  const [articles, total] = await db.$transaction(
    [
      db.article.findMany({
        where,

        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
          author: {
            select: {
              displayName: true,
            },
          },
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

        skip: (page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),

      db.article.count({ where }),
    ],

    {
      isolationLevel: "RepeatableRead",
    }
  );

  return {
    articles,
    total,
    totalPages: Math.ceil(total / ADMIN_PAGE_SIZE),
  };
}

export async function getAdminArticle(id: string) {
  await requireRole("ADMIN");

  if (!articleIdSchema.safeParse(id).success) {
    return null;
  }

  return db.article.findFirst({
    where: {
        id,
        everSubmitted: true,

        status: {
            in: [...ADMIN_ARTICLE_STATUSES],
        },
    },

    select: {
      id: true,
      title: true,
      summary: true,
      body: true,
      status: true,
      version: true,
      createdAt: true,
      updatedAt: true,
      publishedAt: true,

      author: {
        select: {
          displayName: true,
        },
      },

      category: {
        select: {
          name: true,
          isActive: true,
        },
      },

      decisions: {
        select: {
          id: true,
          type: true,
          reason: true,
          fromStatus: true,
          toStatus: true,
          createdAt: true,
          admin: {
            select: {
              displayName: true,
            },
          },
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "asc" },
        ],
      },
    },
  });
}

export async function getAdminCategories(page: number) {
  await requireRole("ADMIN");

  const [categories, total] = await db.$transaction(
    [
      db.category.findMany({
        select: {
          id: true,
          name: true,
          description: true,
          isActive: true,
          updatedAt: true,
        },

        orderBy: [
          { isActive: "desc" },
          { name: "asc" },
          { id: "asc" },
        ],

        skip: (page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),

      db.category.count(),
    ],

    {
      isolationLevel: "RepeatableRead",
    }
  );

  return {
    categories,
    total,
    totalPages: Math.ceil(total / ADMIN_PAGE_SIZE),
  };
}


