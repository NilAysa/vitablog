import { ADMIN_ARTICLE_STATUSES } from "@/lib/permissions";
import type { Metadata } from "next";
import Link from "next/link";

import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, FolderOpen, ShieldCheck } from "lucide-react";

import { requireRole } from "@/lib/auth";
import { getAdminArticles } from "@/services/admin";

import {
  adminStatusFilterSchema,
} from "@/lib/admin-validation";

import { pageParamSchema } from "@/lib/catalog-validation";
import { articleStatusLabels } from "@/lib/article-status";

import ArticleStatus from "@/components/article-status";
import Pagination from "@/components/pagination";

export const metadata: Metadata = {
  title: "Administracija",
};

export const dynamic = "force-dynamic";

function adminHref(
  status: string,
  page = 1
) {
  const params = new URLSearchParams({ status });

  if (page > 1) {
    params.set("page", String(page));
  }

  return `/admin?${params.toString()}`;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;

  const statusResult =
    adminStatusFilterSchema.safeParse(params.status);

  const pageResult =
    pageParamSchema.safeParse(params.page);

  if (!statusResult.success || !pageResult.success) {
    notFound();
  }

  const status = statusResult.data;
  const page = pageResult.data;

  const result = await getAdminArticles(page, status);

  if (page > Math.max(1, result.totalPages)) {
    redirect(
      adminHref(
        status,
        Math.max(1, result.totalPages)
      )
    );
  }

  return (
    <main className="container dashboard">
      <div className="dashboard-heading">
        <div className="page-heading">
          <p className="eyebrow">
            Administracija
          </p>

          <h1>Moderacija članaka</h1>

          <p className="muted">
            Pregledajte sadržaj i upravljajte
            njegovom dostupnošću.
          </p>
        </div>

        <Link
          href="/admin/categories"
          className="button button-secondary"
          prefetch={false}
        >
          <FolderOpen
            size={18}
            aria-hidden="true"
          />

          Kategorije
        </Link>
      </div>

      <nav
        className="admin-navigation"
        aria-label="Administratorska navigacija"
      >
        <Link
          href="/admin"
          aria-current="page"
        >
          Moderacija članaka
        </Link>

        <Link href="/admin/categories">
          Upravljanje kategorijama
        </Link>

      </nav>

      <form
        method="get"
        action="/admin"
        className="catalog-filters"
      >
        <div className="field">
          <label htmlFor="admin-status">
            Status članka
          </label>

          <select
            id="admin-status"
            name="status"
            defaultValue={status}
          >
            <option value="ALL">
              Svi članci dostupni za moderaciju
            </option>

            {ADMIN_ARTICLE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {articleStatusLabels[value]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="button"
        >
          Filtriraj
        </button>
      </form>

      <p className="muted admin-count">
        Broj pronađenih članaka: {result.total}
      </p>

      {result.articles.length === 0 ? (
        <section className="panel empty-state">
          <ShieldCheck
            size={36}
            className="empty-icon"
            aria-hidden="true"
          />

          <h2>Nema članaka za prikaz</h2>

          <p>
            Trenutno nema članaka koji
            odgovaraju odabranom statusu.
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
                  {article.title || "Bez naslova"}
                </h2>

                <p className="muted">
                  Autor: {article.author.displayName}
                </p>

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

              <Link
                href={`/admin/${article.id}`}
                className="button button-secondary"
                prefetch={false}
              >
                Pregledaj

                <ArrowUpRight
                  size={16}
                  aria-hidden="true"
                />
              </Link>
            </article>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={result.totalPages}
        previousHref={adminHref(
          status,
          Math.max(1, page - 1)
        )}
        nextHref={adminHref(status, page + 1)}
      />
    </main>
  );
}
