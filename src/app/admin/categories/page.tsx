
import type { Metadata } from "next";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getAdminCategories } from "@/services/admin";

import {
  manageCategoryAction,
} from "@/actions/admin";

import {
  pageParamSchema,
} from "@/lib/catalog-validation";

import AdminForm from "@/components/admin-form";
import Pagination from "@/components/pagination";

export const metadata: Metadata = {
  title: "Upravljanje kategorijama",
};

export const dynamic = "force-dynamic";

function categoriesHref(page: number) {
  return page > 1
    ? `/admin/categories?page=${page}`
    : "/admin/categories";
}

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  const params = await searchParams;

  const parsed = pageParamSchema.safeParse(
    params.page
  );

  if (!parsed.success) {
    notFound();
  }

  const page = parsed.data;

  const result = await getAdminCategories(page);

  if (page > Math.max(1, result.totalPages)) {
    redirect(
      categoriesHref(
        Math.max(1, result.totalPages)
      )
    );
  }

  return (
    <main className="container dashboard">
      <div className="page-heading">
        <p className="eyebrow">
          Administracija
        </p>

        <h1>Upravljanje kategorijama</h1>

        <p className="muted">
          Organizujte sadržaj VitaBloga i
          upravljajte dostupnim kategorijama.
        </p>
      </div>

      <nav
        className="admin-navigation"
        aria-label="Administratorska navigacija"
      >
        <Link href="/admin">
          Moderacija članaka
        </Link>

        <Link
          href="/admin/categories"
          aria-current="page"
        >
          Upravljanje kategorijama
        </Link>

      </nav>

      <section className="panel category-create-panel">
        <div className="panel-heading">
          <h2>Nova kategorija</h2>

          <p>
            Nova kategorija će odmah biti
            dostupna autorima.
          </p>
        </div>

        <AdminForm
          action={manageCategoryAction}
          label="Kreiraj kategoriju"
        >
          <input
            type="hidden"
            name="intent"
            value="create"
          />

          <div className="field">
            <label htmlFor="new-category-name">
              Naziv kategorije
            </label>

            <input
              id="new-category-name"
              name="name"
              minLength={2}
              maxLength={80}
              placeholder="Naziv nove kategorije"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="new-category-description">
              Opis kategorije
            </label>

            <textarea
              id="new-category-description"
              name="description"
              rows={3}
              maxLength={500}
              placeholder="Kratak opis kategorije..."
            />
          </div>
        </AdminForm>
      </section>

      <div className="category-list-heading">
        <h2>Postojeće kategorije</h2>

        <p className="muted">
          Ukupan broj kategorija: {result.total}
        </p>
      </div>

      {result.categories.length === 0 ? (
        <section className="panel empty-state">
          <h2>Nema kategorija</h2>

          <p>
            Kreirajte prvu kategoriju
            za VitaBlog sadržaj.
          </p>
        </section>
      ) : (
        <div className="category-admin-grid">
          {result.categories.map((category) => {
            const updatedAt =
              category.updatedAt.toISOString();

            return (
              <article
                key={`${category.id}:${updatedAt}`}
                className="panel category-admin-card"
              >
                <div className="category-card-heading">
                  <h2>{category.name}</h2>

                  <span
                    className={
                      category.isActive
                        ? "article-status status-published"
                        : "article-status status-draft"
                    }
                  >
                    {category.isActive
                      ? "Aktivna"
                      : "Neaktivna"}
                  </span>
                </div>

                <AdminForm
                  action={manageCategoryAction}
                  label="Sačuvaj promjene"
                  secondary
                >
                  <input
                    type="hidden"
                    name="intent"
                    value="update"
                  />

                  <input
                    type="hidden"
                    name="categoryId"
                    value={category.id}
                  />

                  <input
                    type="hidden"
                    name="updatedAt"
                    value={updatedAt}
                  />

                  <div className="field">
                    <label
                      htmlFor={`name-${category.id}`}
                    >
                      Naziv
                    </label>

                    <input
                      id={`name-${category.id}`}
                      name="name"
                      defaultValue={category.name}
                      minLength={2}
                      maxLength={80}
                      required
                    />
                  </div>

                  <div className="field">
                    <label
                      htmlFor={`description-${category.id}`}
                    >
                      Opis
                    </label>

                    <textarea
                      id={`description-${category.id}`}
                      name="description"
                      defaultValue={
                        category.description
                      }
                      rows={4}
                      maxLength={500}
                    />
                  </div>
                </AdminForm>

                <div className="category-state-action">
                  <AdminForm
                    action={manageCategoryAction}
                    label={
                      category.isActive
                        ? "Deaktiviraj kategoriju"
                        : "Aktiviraj kategoriju"
                    }
                    secondary={!category.isActive}
                    danger={category.isActive}
                    confirmation={
                      category.isActive
                        ? "Deaktiviranje neće ukloniti postojeće objavljene članke. Nastaviti?"
                        : "Želite li aktivirati kategoriju?"
                    }
                  >
                    <input
                      type="hidden"
                      name="intent"
                      value={
                        category.isActive
                          ? "deactivate"
                          : "activate"
                      }
                    />

                    <input
                      type="hidden"
                      name="categoryId"
                      value={category.id}
                    />

                    <input
                      type="hidden"
                      name="updatedAt"
                      value={updatedAt}
                    />
                  </AdminForm>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={result.totalPages}
        previousHref={categoriesHref(
          Math.max(1, page - 1)
        )}
        nextHref={categoriesHref(page + 1)}
      />
    </main>
  );
}
