
"use server";

import { withActiveSession } from "@/lib/session";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";

import {
  canEditArticle,
  canDeleteArticle,
  canTransitionArticle,
} from "@/lib/permissions";

import {
  articleDraftSchema,
  articleSubmissionSchema,
  authorOperationSchema,
} from "@/lib/author-validation";

import type { ActionState } from "@/lib/action-state";

type MutationResult = ActionState & {
  deleted?: boolean;
};

const UNAVAILABLE =
  "Članak nije dostupan za ovu operaciju.";

const CONFLICT =
  "Članak je u međuvremenu promijenjen. Osvježite stranicu.";

const transitionTargets = {
  returnToDraft: "DRAFT",
  withdraw: "WITHDRAWN",
  republish: "PUBLISHED",
} as const;


export async function createDraftAction():
  Promise<void> {
  await assertSameOrigin();

  const user = await requireRole("AUTHOR");

  const article = await withActiveSession(
    user,

    (tx) =>
      tx.article.create({
        data: {
          authorId: user.id,
          status: "DRAFT",
        },

        select: {
          id: true,
        },
      })
  );

  if (!article) {
    redirect("/login");
  }

  revalidatePath("/author");

  redirect(`/author/${article.id}`);
}


export async function authorArticleAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  const user = await requireRole("AUTHOR");

  const parsed = authorOperationSchema.safeParse({
    articleId: formData.get("articleId"),
    version: formData.get("version"),
    intent: formData.get("intent"),
  });

  if (!parsed.success) {
    return {
      error: "Zahtjev nije ispravan.",
    };
  }

  const { articleId, version, intent } =
    parsed.data;

  const result = await withActiveSession(
    user,
    async (tx): Promise<MutationResult> => {
      const article = await tx.article.findFirst({
        where: {
          id: articleId,
          authorId: user.id,
        },

        select: {
          id: true,
          status: true,
          version: true,
          everSubmitted: true,
          categoryId: true,
          publishedAt: true,
        },
      });

      if (!article) {
        return { error: UNAVAILABLE };
      }

      if (article.version !== version) {
        return { error: CONFLICT };
      }

      const where = {
        id: article.id,
        authorId: user.id,
        version,
        status: article.status,

        author: {
          role: "AUTHOR" as const,
          authVersion: user.authVersion,
        },
      };

      // Delete an article only if it has never
      // been submitted for moderation.
      if (intent === "delete") {
        if (
          !canDeleteArticle(
            user.role,
            article.status,
            true,
            article.everSubmitted
          )
        ) {
          return { error: UNAVAILABLE };
        }

        const deleted =
          await tx.article.deleteMany({
            where: {
              ...where,
              everSubmitted: false,
            },
          });

        return deleted.count === 1
          ? { deleted: true }
          : { error: CONFLICT };
      }

      // Editing and submitting a draft.
      if (
        intent === "save" ||
        intent === "submit"
      ) {
        if (
          !canEditArticle(
            user.role,
            article.status,
            true
          )
        ) {
          return { error: UNAVAILABLE };
        }

        if (
          intent === "submit" &&
          !canTransitionArticle(
            user.role,
            article.status,
            "PENDING",
            true
          )
        ) {
          return { error: UNAVAILABLE };
        }

        const input = {
          title: formData.get("title"),
          summary: formData.get("summary"),
          body: formData.get("body"),
          categoryId: formData.get("categoryId"),
        };

        const schema =
          intent === "submit"
            ? articleSubmissionSchema
            : articleDraftSchema;

        const draft = schema.safeParse(input);

        if (!draft.success) {
          return {
            error:
              draft.error.issues[0]?.message ??
              "Provjerite unesene podatke.",
          };
        }

        const categoryId =
          draft.data.categoryId || null;

        // A new category selection must be active.
        // Submission always requires an active category.
        if (
          categoryId &&
          (
            intent === "submit" ||
            categoryId !== article.categoryId
          )
        ) {
          const categories = await tx.$queryRaw<
            { id: string }[]
          >`
            SELECT "id"
            FROM "Category"
            WHERE "id" = ${categoryId}::uuid
              AND "isActive" = true
            FOR SHARE
          `;

          if (categories.length !== 1) {
            return {
              error:
                "Odaberite dostupnu aktivnu kategoriju.",
            };
          }
        }

        const updated =
          await tx.article.updateMany({
            where,

            data: {
              title: draft.data.title,
              summary: draft.data.summary,
              body: draft.data.body,
              categoryId,

              version: {
                increment: 1,
              },

              ...(intent === "submit"
                ? {
                    status: "PENDING" as const,
                    everSubmitted: true,
                  }
                : {}),
            },
          });

        if (updated.count !== 1) {
          return { error: CONFLICT };
        }

        return {
          success:
            intent === "submit"
              ? "Članak je poslan na pregled."
              : "Nacrt je uspješno sačuvan.",
        };
      }

      // Other permitted author transitions.
      const target = transitionTargets[intent];

      if (
        !canTransitionArticle(
          user.role,
          article.status,
          target,
          true
        )
      ) {
        return { error: UNAVAILABLE };
      }

      const updated =
        await tx.article.updateMany({
          where,

          data: {
            status: target,

            version: {
              increment: 1,
            },

            ...(target === "PUBLISHED" &&
            !article.publishedAt
              ? { publishedAt: new Date() }
              : {}),
          },
        });

      if (updated.count !== 1) {
        return { error: CONFLICT };
      }

      return {
        success:
          "Status članka je uspješno promijenjen.",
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
    return { error: result.error };
  }

  revalidatePath("/");
  revalidatePath("/saved");
  revalidatePath("/author");
  revalidatePath(`/author/${articleId}`);
  revalidatePath(`/articles/${articleId}`);
  revalidatePath("/admin");
  revalidatePath(`/admin/${articleId}`);

  if (result.deleted) {
    redirect("/author");
  }

  return {
    success: result.success,
  };
}
