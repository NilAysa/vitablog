
import { z } from "zod";

export const articleIdSchema = z.uuid();

export const catalogFilterSchema = z.object({
  q: z.string().trim().max(100).default(""),
  category: z.union([
    z.literal(""),
    z.uuid(),
  ]).default(""),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .default(1),
});

export type CatalogFilters = z.infer<
  typeof catalogFilterSchema
>;

export const savedArticleSchema = z.object({
  articleId: articleIdSchema,
  intent: z.enum(["save", "remove"]),
});

export function catalogHref(
  filters: CatalogFilters,
  page = 1
): string {
  const params = new URLSearchParams();

  if (filters.q) {
    params.set("q", filters.q);
  }

  if (filters.category) {
    params.set("category", filters.category);
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query ? `/?${query}` : "/";
}

export function savedHref(page: number): string {
  return page > 1 ? `/saved?page=${page}` : "/saved";
}


export const pageParamSchema = z
  .string()
  .regex(/^[1-9]\d{0,3}$/)
  .transform(Number)
  .pipe(z.number().int().min(1).max(1000))
  .optional()
  .transform((value) => value ?? 1);