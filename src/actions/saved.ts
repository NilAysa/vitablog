
"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";

import {
  savedArticleSchema,
} from "@/lib/catalog-validation";

import type { ActionState } from "@/lib/action-state";

export async function changeSavedArticleAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  const user = await requireUser();

  const parsed = savedArticleSchema.safeParse({
    articleId: formData.get("articleId"),
    intent: formData.get("intent"),
  });

  if (!parsed.success) {
    return {
      error: "Zahtjev nije ispravan.",
    };
  }

  const { articleId, intent } = parsed.data;

  if (intent === "remove") {
    await db.savedArticle.deleteMany({
      where: {
        userId: user.id,
        articleId,
      },
    });

    revalidatePath("/saved");
    revalidatePath(`/articles/${articleId}`);

    return {
      success: "Članak je uklonjen.",
    };
  }

  const saved = await db.$transaction(
    async (tx) => {
      const articles = await tx.$queryRaw<
        { id: string }[]
      >`
        SELECT "id"
        FROM "Article"
        WHERE "id" = ${articleId}::uuid
          AND "status" = 'PUBLISHED'
        FOR SHARE
      `;

      if (articles.length !== 1) {
        return false;
      }

      await tx.savedArticle.createMany({
        data: [
          {
            userId: user.id,
            articleId,
          },
        ],

        skipDuplicates: true,
      });

      return true;
    }
  );

  if (!saved) {
    return {
      error: "Članak trenutno nije dostupan.",
    };
  }

  revalidatePath("/saved");
  revalidatePath(`/articles/${articleId}`);

  return {
    success: "Članak je uspješno sačuvan.",
  };
}
