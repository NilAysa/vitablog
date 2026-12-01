
import Link from "next/link";

type PaginationProps = {
  page: number;
  totalPages: number;
  previousHref: string;
  nextHref: string;
};

export default function Pagination({
  page,
  totalPages,
  previousHref,
  nextHref,
}: PaginationProps) {
  const lastPage = Math.min(totalPages, 1000);

  if (lastPage <= 1 && page === 1) {
    return null;
  }

  return (
    <nav
      className="pagination"
      aria-label="Stranice rezultata"
    >
      {page > 1 ? (
        <Link
          href={previousHref}
          className="button button-secondary"
          prefetch={false}
        >
          Prethodna
        </Link>
      ) : (
        <button
          className="button button-secondary"
          disabled
        >
          Prethodna
        </button>
      )}

      <span aria-current="page">
        Stranica {page} od {Math.max(1, lastPage)}
      </span>

      {page < lastPage ? (
        <Link
          href={nextHref}
          className="button button-secondary"
          prefetch={false}
        >
          Sljedeća
        </Link>
      ) : (
        <button
          className="button button-secondary"
          disabled
        >
          Sljedeća
        </button>
      )}
    </nav>
  );
}
