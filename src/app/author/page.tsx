
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Plus, ArrowUpRight, FileText } from "lucide-react";

import { requireRole } from "@/lib/auth";
import { createDraftAction } from "@/actions/author";
import { getAuthorArticles } from "@/services/author";
import { pageParamSchema } from "@/lib/catalog-validation";

import ArticleStatus from "@/components/article-status";
import Pagination from "@/components/pagination";

export const metadata: Metadata = {
  title: "Moji članci",
};

export const dynamic = "force-dynamic";

function authorHref(page: number) {
  return page > 1
    ? `/author?page=${page}`
    : "/author";
}

export default async function AuthorPage({
  searchParams,
}: {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  const user = await requireRole("AUTHOR");

  const params = await searchParams;

  const parsed = pageParamSchema.safeParse(
    params.page
  );

  if (!parsed.success) {
    notFound();
  }

  const page = parsed.data;

  const result = await getAuthorArticles(page);

  if (page > Math.max(1, result.totalPages)) {
    redirect(
      authorHref(Math.max(1, result.totalPages))
    );
  }

  return (
    <main className="container dashboard">
      <div className="dashboard-heading">
        <div className="page-heading">
          <p className="eyebrow">
            Autorski prostor
          </p>

          <h1>Moji članci</h1>

          <p className="muted">
            Dobro došli, {user.displayName}.
            Upravljajte svojim člancima i nacrtima.
          </p>
        </div>

        <form action={createDraftAction}>
          <button
            type="submit"
            className="button"
          >
            <Plus size={18} aria-hidden="true" />
            Novi članak
          </button>
        </form>
      </div>

      <p className="muted author-count">
        Ukupan broj članaka: {result.total}
      </p>

      {result.articles.length === 0 ? (
        <section className="panel empty-state">
          <FileText
            size={34}
            className="empty-icon"
            aria-hidden="true"
          />

          <h2>Još nemate članaka</h2>

          <p>
            Kreirajte svoj prvi nacrt i
            podijelite znanje sa zajednicom.
          </p>
        </section>
      ) : (
        <div className="author-list">
          {result.articles.map((article) => (
            <article
              key={article.id}
              className="author-list-item"
            >
              <div className="author-item-main">
                <div className="article-item-meta">
                  <ArticleStatus
                    status={article.status}
                  />

                  <span>
                    {article.category?.name ??
                      "Bez kategorije"}
                  </span>
                </div>

                <h2>
                  {article.title || "Novi nacrt"}
                </h2>

                <p className="field-hint">
                  Ažurirano:{" "}
                  {new Intl.DateTimeFormat(
                    "bs-BA",
                    {
                      dateStyle: "medium",
                      timeZone: "Europe/Sarajevo",
                    }
                  ).format(article.updatedAt)}
                </p>
              </div>

              <div className="author-item-actions">
                <Link
                  href={`/author/${article.id}`}
                  className="button button-secondary"
                  prefetch={false}
                >
                  {article.status === "DRAFT"
                    ? "Uredi"
                    : "Detalji"}

                  <ArrowUpRight
                    size={16}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={result.totalPages}
        previousHref={authorHref(
          Math.max(1, page - 1)
        )}
        nextHref={authorHref(page + 1)}
      />
    </main>
  );
}
