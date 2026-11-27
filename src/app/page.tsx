
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles.navigation}`}>
          <span className={styles.logo}>
            VitaBlog<span>.</span>
          </span>

          <span className={styles.navText}>
            Zdravlje i svakodnevne navike
          </span>
        </div>
      </header>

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
          </div>
        </section>

        <section className={`container ${styles.articles}`}>
          <h2>Najnoviji članci</h2>

          <div className={styles.empty}>
            Trenutno nema objavljenih članaka.
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className="container">
          VitaBlog © {new Date().getFullYear()}
        </div>
      </footer>
    </>
  );
}
