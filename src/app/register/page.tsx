// stranica za registraciju


import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { RegisterForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Registracija",
};

export default async function RegisterPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/");
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-heading">
          <p className="eyebrow">Postanite dio zajednice</p>

          <h1>Kreirajte račun</h1>

          <p>
            Otkrijte sadržaj VitaBloga ili podijelite
            vlastito znanje s čitaocima.
          </p>
        </div>

        <RegisterForm />

        <p className="auth-footer">
          Već imate račun?{" "}
          <Link href="/login">
            Prijavite se
          </Link>
        </p>
      </section>
    </main>
  );
}
