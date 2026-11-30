// stranica za prijavu

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Prijava",
};

type LoginPageProps = {
  searchParams: Promise<{
    registered?: string;
    passwordChanged?: string;
  }>;
};

export default async function LoginPage({
  searchParams,
}: LoginPageProps) {
  const user = await getCurrentUser();

  if (user) {
    redirect("/");
  }

  const params = await searchParams;

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-heading">
          <p className="eyebrow">Dobro došli</p>

          <h1>Prijavite se</h1>

          <p>
            Nastavite istraživati zdravije
            svakodnevne navike.
          </p>
        </div>

        {params.registered === "1" && (
          <p className="form-notice" role="status">
            Zahtjev za registraciju je obrađen.
            Ako je račun uspješno kreiran,
            sada se možete prijaviti.
          </p>
        )}

        {params.passwordChanged === "1" && (
          <p className="form-notice" role="status">
            Ako ste promijenili lozinku,
            prijavite se novom lozinkom.
          </p>
        )}

        <LoginForm />

        <p className="auth-footer">
          Nemate račun?{" "}
          <Link href="/register">
            Registrujte se
          </Link>
        </p>
      </section>
    </main>
  );
}
