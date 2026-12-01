
import Link from "next/link";
import { Bookmark } from "lucide-react";

import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/actions/auth";

import styles from "./header.module.css";

export default async function Header() {
  const user = await getCurrentUser();

  return (
    <header className={styles.header}>
      <div className={`container ${styles.navigation}`}>
        <Link href="/" className={styles.logo}>
          VitaBlog<span>.</span>
        </Link>

        <nav
          className={styles.links}
          aria-label="Glavna navigacija"
        >
          <Link href="/">Početna</Link>

          <Link href="/#catalog">
            Članci
          </Link>

          {user ? (
            <>
              <Link
                href="/saved"
                prefetch={false}
                className={styles.iconLink}
              >
                <Bookmark
                  size={15}
                  aria-hidden="true"
                />
                Sačuvano
              </Link>

              {user.role === "AUTHOR" && (
                <Link
                  href="/author"
                  prefetch={false}
                >
                  Moji članci
                </Link>
              )}

              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  prefetch={false}
                >
                  Administracija
                </Link>
              )}

              <Link
                href="/profile"
                prefetch={false}
              >
                Moj profil
              </Link>

              <form action={logoutAction}>
                <button
                  type="submit"
                  className={styles.logout}
                >
                  Odjava
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login">
                Prijava
              </Link>

              <Link
                href="/register"
                className={styles.register}
              >
                Registracija
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
