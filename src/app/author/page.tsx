
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Autorski panel",
};

export default async function AuthorPage() {
  const user = await requireRole("AUTHOR");

  return (
    <main className="container dashboard">
      <div className="page-heading">
        <p className="eyebrow">Autorski prostor</p>

        <h1>Moji članci</h1>

        <p className="muted">
          Dobro došli, {user.displayName}.
        </p>
      </div>

      <section className="panel empty-state">
        <h2>Autorski panel</h2>

        <p>
          Ovdje će se nalaziti vaši članci, nacrti
          i statusi moderatorskih pregleda.
        </p>
      </section>
    </main>
  );
}
