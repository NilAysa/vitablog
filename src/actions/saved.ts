
"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";

import {
  withActiveSession,
} from "@/lib/session";

import {
  savedArticleSchema,
} from "@/lib/catalog-validation";

import type {
  ActionState,
} from "@/lib/action-state";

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

  const result = await withActiveSession(
    user,

    async (tx): Promise<ActionState> => {
      if (intent === "remove") {
        await tx.savedArticle.deleteMany({
          where: {
            userId: user.id,
            articleId,
          },
        });

        return {
          success: "Članak je uklonjen.",
        };
      }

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
        return {
          error:
            "Članak trenutno nije dostupan.",
        };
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

      return {
        success:
          "Članak je uspješno sačuvan.",
      };
    }
  );

  if (!result) {
    return {
      error:
        "Sesija više nije važeća. Prijavite se ponovo.",
    };
  }

  if (result.error) {
    return result;
  }

  revalidatePath("/saved");
  revalidatePath(`/articles/${articleId}`);

  return result;
}
