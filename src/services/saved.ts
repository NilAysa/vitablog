
import "server-only";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

import {
  articleCardSelect,
  PAGE_SIZE,
} from "@/services/articles";

export async function getSavedArticles(page: number) {
  const user = await requireUser();

  return db.$transaction(
    async (tx) => {
      const where = {
        userId: user.id,
      };

      const savedItems =
        await tx.savedArticle.findMany({
          where,

          select: {
            articleId: true,
            createdAt: true,
          },

          orderBy: [
            { createdAt: "desc" },
            { articleId: "asc" },
          ],

          skip: (page - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        });

      const total = await tx.savedArticle.count({
        where,
      });

      const articleIds = savedItems.map(
        (item) => item.articleId
      );

      const publishedArticles =
        await tx.article.findMany({
          where: {
            id: {
              in: articleIds,
            },

            status: "PUBLISHED",
          },

          select: articleCardSelect,
        });

      const articlesById = new Map(
        publishedArticles.map(
          (article) => [article.id, article]
        )
      );

      return {
        items: savedItems.map((item) => ({
          articleId: item.articleId,
          savedAt: item.createdAt,

          article:
            articlesById.get(item.articleId) ??
            null,
        })),

        total,

        totalPages: Math.ceil(
          total / PAGE_SIZE
        ),
      };
    },

    {
      isolationLevel: "RepeatableRead",
    }
  );
}
