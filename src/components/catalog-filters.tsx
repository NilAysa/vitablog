
import Link from "next/link";
import { Search } from "lucide-react";

import type {
  CatalogFilters as FilterValues,
} from "@/lib/catalog-validation";

type CatalogFiltersProps = {
  filters: FilterValues;
  categories: {
    id: string;
    name: string;
  }[];
};

export default function CatalogFilters({
  filters,
  categories,
}: CatalogFiltersProps) {
  return (
    <form
      action="/"
      method="get"
      className="catalog-filters"
      role="search"
      aria-label="Pretraga članaka"
    >
      <div className="field">
        <label htmlFor="catalog-search">
          Pretraga
        </label>

        <input
          id="catalog-search"
          type="search"
          name="q"
          defaultValue={filters.q}
          maxLength={100}
          placeholder="Pretražite po naslovu..."
        />
      </div>

      <div className="field">
        <label htmlFor="catalog-category">
          Kategorija
        </label>

        <select
          id="catalog-category"
          name="category"
          defaultValue={filters.category}
        >
          <option value="">
            Sve kategorije
          </option>

          {categories.map((category) => (
            <option
              key={category.id}
              value={category.id}
            >
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="button">
        <Search size={17} aria-hidden="true" />
        Pretraži
      </button>

      {(filters.q || filters.category) && (
        <Link
          href="/"
          className="button button-secondary"
        >
          Poništi
        </Link>
      )}
    </form>
  );
}
