
import { z } from "zod";

const safeText = (max: number) =>
  z
    .string()
    .max(max, `Maksimalan broj znakova je ${max}.`)
    .refine(
      (value) => !value.includes("\u0000"),
      "Tekst sadrži nedozvoljene znakove."
    );

export const articleDraftSchema = z.object({
  title: safeText(180).transform(
    (value) => value.trim()
  ),

  summary: safeText(500).transform(
    (value) => value.trim()
  ),

  body: safeText(30000),

  categoryId: z.union([
    z.literal(""),
    z.uuid(),
  ]),
});

export const articleSubmissionSchema =
  articleDraftSchema.refine(
    (data) =>
      data.title.length > 0 &&
      data.summary.length > 0 &&
      data.body.trim().length > 0 &&
      data.categoryId !== "",
    {
      message:
        "Prije slanja na pregled popunite naslov, sažetak, sadržaj i kategoriju.",
    }
  );

export const articleVersionSchema = z
  .string()
  .regex(/^(0|[1-9]\d{0,9})$/)
  .transform(Number)
  .pipe(
    z.number().int().min(0).max(2147483646)
  );

export const authorOperationSchema = z.object({
  articleId: z.uuid(),

  version: articleVersionSchema,

  intent: z.enum([
    "save",
    "submit",
    "returnToDraft",
    "withdraw",
    "republish",
    "delete",
  ]),
});
