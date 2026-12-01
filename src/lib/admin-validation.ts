import { ADMIN_ARTICLE_STATUSES } from "./permissions";
import { z } from "zod";

import { articleVersionSchema } from "./author-validation";

export const moderationOperations = {
  approve: {
    from: "PENDING",
    to: "PUBLISHED",
    type: "APPROVE",
  },
  reject: {
    from: "PENDING",
    to: "REJECTED",
    type: "REJECT",
  },
  hide: {
    from: "PUBLISHED",
    to: "HIDDEN",
    type: "HIDE",
  },
  restore: {
    from: "HIDDEN",
    to: "PUBLISHED",
    type: "RESTORE",
  },
} as const;

export const moderationSchema = z
  .object({
    articleId: z.uuid(),
    version: articleVersionSchema,

    intent: z.enum([
      "approve",
      "reject",
      "hide",
      "restore",
    ]),

    reason: z
      .string()
      .trim()
      .max(2000)
      .refine(
        (value) => !value.includes("\u0000"),
        "Razlog sadrži nedozvoljene znakove."
      ),
  })
  .refine(
    (data) =>
      !["reject", "hide"].includes(data.intent) ||
      data.reason.length > 0,
    {
      message:
        "Razlog odbijanja ili skrivanja je obavezan.",
      path: ["reason"],
    }
  );

const categoryNameSchema = z
  .string()
  .trim()
  .min(2, "Naziv mora imati najmanje 2 znaka.")
  .max(80, "Naziv može imati najviše 80 znakova.")
  .refine(
    (value) =>
      !/[\u0000-\u001F\u007F-\u009F]/u.test(value),
    "Naziv sadrži nedozvoljene znakove."
  );

const categoryDescriptionSchema = z
  .string()
  .trim()
  .max(500, "Opis može imati najviše 500 znakova.")
  .refine(
    (value) => !value.includes("\u0000"),
    "Opis sadrži nedozvoljene znakove."
  );

const categoryFields = {
  name: categoryNameSchema,
  description: categoryDescriptionSchema,
};

const categoryIdentity = {
  categoryId: z.uuid(),
  updatedAt: z.iso.datetime(),
};

export const categoryActionSchema =
  z.discriminatedUnion("intent", [
    z.object({
      intent: z.literal("create"),
      ...categoryFields,
    }),

    z.object({
      intent: z.literal("update"),
      ...categoryIdentity,
      ...categoryFields,
    }),

    z.object({
      intent: z.literal("activate"),
      ...categoryIdentity,
    }),

    z.object({
      intent: z.literal("deactivate"),
      ...categoryIdentity,
    }),
  ]);

export const adminStatusFilterSchema = z
  .enum(["ALL", ...ADMIN_ARTICLE_STATUSES])
  .default("PENDING");
