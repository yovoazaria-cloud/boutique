import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Shell from "@/components/Shell";

export const metadata: Metadata = {
  title: "Cahier de Dettes Boutique — Rappels automatiques",
  description: "Cahier de charge pour boutiquier : clients en dette, dates et heures de promesse, envoi automatique de messages.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-[#f6f3ec] text-slate-900 antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
