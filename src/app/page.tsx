
import Link from "next/link";
import { notFound } from "next/navigation";

import ArticleCard from "@/components/article-card";
import CatalogFilters from "@/components/catalog-filters";
import Pagination from "@/components/pagination";

import {
  getCatalogCategories,
  getPublishedArticles,
} from "@/services/articles";

import {
  catalogFilterSchema,
  catalogHref,
} from "@/lib/catalog-validation";

import styles from "./page.module.css";

type HomePageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

export default async function HomePage({
  searchParams,
}: HomePageProps) {
  const params = await searchParams;

  const parsed = catalogFilterSchema.safeParse({
    q: params.q,
    category: params.category,
    page: params.page,
  });

  const categories = await getCatalogCategories();

  const filters = parsed.success
    ? parsed.data
    : {
        q: "",
        category: "",
        page: 1,
      };

  const validCategory =
    !filters.category ||
    categories.some(
      (category) => category.id === filters.category
    );

  const validFilters = parsed.success && validCategory;

  const result = validFilters
    ? await getPublishedArticles(filters)
    : null;

  if (
    result &&
    filters.page > Math.max(1, result.totalPages)
  ) {
    notFound();
  }

  return (
    <main>
      <section className={styles.hero}>
        <div className="container">
          <p className={styles.eyebrow}>
            Zdravlje · Ravnoteža · Navike
          </p>

          <h1>
            Male navike.
            <br />
            Velike promjene.
          </h1>

          <p className={styles.description}>
            Prostor za znanje, inspiraciju i zdraviji
            svakodnevni život.
          </p>

          <Link
            href="#catalog"
            className={`button ${styles.heroButton}`}
          >
            Istražite članke
          </Link>
        </div>
      </section>

      <section
        id="catalog"
        className={`container ${styles.articles}`}
      >
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>
            VitaBlog magazin
          </p>

          <h2>Istražite članke</h2>

          <p>
            Pronađite sadržaj koji odgovara
            vašim interesovanjima.
          </p>
        </div>

        <CatalogFilters
          filters={filters}
          categories={categories}
        />

        {!result ? (
          <div className={styles.empty}>
            <h3>Neispravni kriteriji pretrage</h3>

            <p>
              Provjerite parametre ili poništite
              pretragu.
            </p>

            <Link
              href="/"
              className="button button-secondary"
            >
              Poništi pretragu
            </Link>
          </div>
        ) : (
          <>
            <p className={styles.resultCount}>
              Broj pronađenih članaka: {result.total}
            </p>

            {result.articles.length === 0 ? (
              <div className={styles.empty}>
                <h3>Nema pronađenih članaka</h3>

                <p>
                  Pokušajte promijeniti kriterije
                  pretrage ili odabrati drugu
                  kategoriju.
                </p>
              </div>
            ) : (
              <div className="article-grid">
                {result.articles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                  />
                ))}
              </div>
            )}

            <Pagination
              page={filters.page}
              totalPages={result.totalPages}
              previousHref={catalogHref(
                filters,
                Math.max(1, filters.page - 1)
              )}
              nextHref={catalogHref(
                filters,
                filters.page + 1
              )}
            />
          </>
        )}
      </section>
    </main>
  );
}
