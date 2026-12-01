
import type { Metadata } from "next";
import Link from "next/link";
import {
  notFound,
  redirect,
} from "next/navigation";

import {
  Bookmark,
  FileX,
} from "lucide-react";

import { requireUser } from "@/lib/auth";

import {
  pageParamSchema,
  savedHref,
} from "@/lib/catalog-validation";

import {
  getSavedArticles,
} from "@/services/saved";

import ArticleCard from "@/components/article-card";
import Pagination from "@/components/pagination";
import SaveArticleForm from "@/components/save-article-form";

export const metadata: Metadata = {
  title: "Sačuvani članci",
};

export const dynamic = "force-dynamic";

export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  await requireUser();

  const params = await searchParams;

  const parsed = pageParamSchema.safeParse(
    params.page
  );

  if (!parsed.success) {
    notFound();
  }

  const page = parsed.data;

  const result = await getSavedArticles(page);

  if (page > Math.max(1, result.totalPages)) {
    redirect(
      savedHref(
        Math.max(1, result.totalPages)
      )
    );
  }

  return (
    <main className="container dashboard">
      <div className="page-heading">
        <p className="eyebrow">
          Vaša privatna kolekcija
        </p>

        <h1>Sačuvani članci</h1>

        <p className="muted">
          Sadržaj kojem se želite ponovo vratiti,
          na jednom mjestu.
        </p>
      </div>

      {result.total === 0 ? (
        <section className="panel empty-state">
          <Bookmark
            size={36}
            className="empty-icon"
            aria-hidden="true"
          />

          <h2>Još nemate sačuvanih članaka</h2>

          <p>
            Otvorite članak koji vas interesuje
            i dodajte ga u svoju kolekciju.
          </p>

          <Link
            href="/#catalog"
            className="button empty-button"
          >
            Istražite članke
          </Link>
        </section>
      ) : (
        <>
          <p className="muted author-count">
            Broj sačuvanih članaka: {result.total}
          </p>

          <div className="article-grid">
            {result.items.map((item) =>
              item.article ? (
                <ArticleCard
                  key={item.articleId}
                  article={item.article}
                >
                  <SaveArticleForm
                    articleId={item.articleId}
                    isSaved={true}
                  />
                </ArticleCard>
              ) : (
                <article
                  key={item.articleId}
                  className="panel unavailable-card"
                >
                  <FileX
                    size={30}
                    className="empty-icon"
                    aria-hidden="true"
                  />

                  <h2>Članak nije dostupan</h2>

                  <p className="muted">
                    Ovaj sadržaj trenutno nije
                    javno objavljen.
                  </p>

                  <SaveArticleForm
                    articleId={item.articleId}
                    isSaved={true}
                  />
                </article>
              )
            )}
          </div>

          <Pagination
            page={page}
            totalPages={result.totalPages}
            previousHref={savedHref(
              Math.max(1, page - 1)
            )}
            nextHref={savedHref(page + 1)}
          />
        </>
      )}
    </main>
  );
}
