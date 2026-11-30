
import type { Metadata } from "next";
import { Lora, Manrope } from "next/font/google";

import Header from "@/components/header";

import "./globals.css";

const lora = Lora({
  subsets: ["latin", "latin-ext"],
  variable: "--font-heading",
});

const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "VitaBlog",
    template: "%s | VitaBlog",
  },
  description:
    "Prostor za zdravlje, ravnotežu i kvalitetnije svakodnevne navike.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bs">
      <body
        className={`${lora.variable} ${manrope.variable}`}
      >
        <Header />

        {children}

        <footer className="site-footer">
          <div className="container footer-content">
            <span>
              VitaBlog © {new Date().getFullYear()}
            </span>

            <span>
              Zdravlje i svakodnevne navike.
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
