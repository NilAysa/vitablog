// administratorski panel


import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Administracija",
};

export default async function AdminPage() {
  await requireRole("ADMIN");

  return (
    <main className="container dashboard">
      <div className="page-heading">
        <p className="eyebrow">Administracija</p>

        <h1>Administratorski panel</h1>

        <p className="muted">
          Upravljanje sadržajem i kategorijama.
        </p>
      </div>

      <section className="panel empty-state">
        <h2>Moderacija članaka</h2>

        <p>
          Ovdje će se nalaziti članci koji zahtijevaju
          moderatorski pregled i historija odluka.
        </p>
      </section>
    </main>
  );
}
