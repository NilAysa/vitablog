
"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { canTransitionArticle } from "@/lib/permissions";

import {
  moderationSchema,
  moderationOperations,
  categoryActionSchema,
} from "@/lib/admin-validation";

import type { ActionState } from "@/lib/action-state";

const UNAVAILABLE =
  "Članak nije dostupan za ovu operaciju.";

const CONFLICT =
  "Podaci su u međuvremenu promijenjeni. Osvježite stranicu.";

export async function moderateArticleAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  const admin = await requireRole("ADMIN");

  const parsed = moderationSchema.safeParse({
    articleId: formData.get("articleId"),
    version: formData.get("version"),
    intent: formData.get("intent"),
    reason: formData.get("reason") ?? "",
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Zahtjev nije ispravan.",
    };
  }

  const { articleId, version, intent, reason } =
    parsed.data;

  const operation = moderationOperations[intent];

  const result = await db.$transaction(
    async (tx): Promise<ActionState> => {
      const currentAdmin = await tx.user.findFirst({
        where: {
          id: admin.id,
          role: "ADMIN",
          authVersion: admin.authVersion,
        },
        select: {
          id: true,
        },
      });

      if (!currentAdmin) {
        return {
          error: "Sesija više nije važeća.",
        };
      }

      const article = await tx.article.findFirst({
        where: {
          id: articleId,
          everSubmitted: true,
        },

        select: {
          id: true,
          status: true,
          version: true,
          publishedAt: true,
        },
      });

      if (!article) {
        return {
          error: UNAVAILABLE,
        };
      }

      if (article.version !== version) {
        return {
          error: CONFLICT,
        };
      }

      if (
        article.status !== operation.from ||
        !canTransitionArticle(
          "ADMIN",
          article.status,
          operation.to,
          false
        )
      ) {
        return {
          error: UNAVAILABLE,
        };
      }

      const updated = await tx.article.updateMany({
        where: {
          id: articleId,
          version,
          status: operation.from,
          everSubmitted: true,
        },

        data: {
          status: operation.to,

          version: {
            increment: 1,
          },

          ...(operation.to === "PUBLISHED" &&
          !article.publishedAt
            ? {
                publishedAt: new Date(),
              }
            : {}),
        },
      });

      if (updated.count !== 1) {
        return {
          error: CONFLICT,
        };
      }

      await tx.moderationDecision.create({
        data: {
          articleId,
          adminId: admin.id,
          type: operation.type,
          reason: reason || null,
          fromStatus: operation.from,
          toStatus: operation.to,
        },
      });

      return {
        success: "Moderatorska odluka je evidentirana.",
      };
    }
  );

  if (result.error) {
    return result;
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/admin/${articleId}`);
  revalidatePath("/author");
  revalidatePath(`/author/${articleId}`);
  revalidatePath(`/articles/${articleId}`);
  revalidatePath("/saved");

  return result;
}

export async function manageCategoryAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  await requireRole("ADMIN");

  const parsed = categoryActionSchema.safeParse({
    intent: formData.get("intent"),
    categoryId: formData.get("categoryId"),
    updatedAt: formData.get("updatedAt"),
    name: formData.get("name"),
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Zahtjev nije ispravan.",
    };
  }

  const data = parsed.data;

  let message: string;

  try {
    if (data.intent === "create") {
      await db.category.create({
        data: {
          name: data.name,
          description: data.description,
          isActive: true,
        },
      });

      message = "Kategorija je uspješno kreirana.";
    } else {
      const where = {
        id: data.categoryId,
        updatedAt: new Date(data.updatedAt),
      };

      if (data.intent === "update") {
        const updated = await db.category.updateMany({
          where,

          data: {
            name: data.name,
            description: data.description,
          },
        });

        if (updated.count !== 1) {
          return {
            error: CONFLICT,
          };
        }

        message = "Kategorija je uspješno ažurirana.";
      } else {
        const isActive = data.intent === "activate";

        const updated = await db.category.updateMany({
          where: {
            ...where,
            isActive: !isActive,
          },

          data: {
            isActive,
          },
        });

        if (updated.count !== 1) {
          return {
            error: CONFLICT,
          };
        }

        message = isActive
          ? "Kategorija je aktivirana."
          : "Kategorija je deaktivirana.";
      }
    }
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        error: "Kategorija s tim nazivom već postoji.",
      };
    }

    console.error("Category operation failed.");

    return {
      error:
        "Operaciju trenutno nije moguće izvršiti.",
    };
  }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/categories");
    revalidatePath("/admin/[id]", "page");
    revalidatePath("/author");
    revalidatePath("/author/[id]", "page");
    revalidatePath("/articles/[id]", "page");
    revalidatePath("/saved");

  return {
    success: message,
  };
}
