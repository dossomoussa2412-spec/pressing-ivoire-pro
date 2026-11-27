import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ivoire Pressing Pro - Gestion Complète de Pressing en Côte d'Ivoire",
  description: "Solution moderne de gestion de pressing, blanchisserie et encaissement en FCFA (Abidjan, Côte d'Ivoire)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-brand-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
