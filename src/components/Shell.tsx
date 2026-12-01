"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Tableau de bord", icon: "📊" },
  { href: "/dettes", label: "Dettes & Prêts", icon: "📒" },
  { href: "/clients", label: "Clients", icon: "👥" },
  { href: "/echeancier", label: "Échéancier", icon: "🗓️" },
  { href: "/rappels", label: "Messages auto", icon: "💬" },
  { href: "/parametres", label: "Paramètres", icon: "⚙️" },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [shop, setShop] = useState<any>(null);
  const [autoPulse, setAutoPulse] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/parametres").then((r) => r.json()).then(setShop).catch(() => {});
  }, []);

  // Moteur automatique côté client : vérifie toutes les 60s que le système envoie les messages
  useEffect(() => {
    let timer: any;
    const run = async () => {
      try {
        const res = await fetch("/api/rappels/check", { method: "POST" });
        const data = await res.json();
        if (data.envoyes > 0) {
          setAutoPulse(`🤖 ${data.envoyes} message(s) envoyé(s) automatiquement aux débiteurs`);
          setTimeout(() => setAutoPulse(null), 8000);
          window.dispatchEvent(new CustomEvent("rappels-auto", { detail: data }));
        }
      } catch {}
    };
    run();
    timer = setInterval(run, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-slate-900">
      {/* Barre haute mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-amber-100 bg-[#1c1917]/95 px-4 py-3 text-white backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-400 text-xl">🏪</span>
          <div>
            <p className="text-sm font-extrabold leading-none">{shop?.nomBoutique || "Ma Boutique"}</p>
            <p className="text-[11px] text-amber-200">Cahier de dettes intelligent</p>
          </div>
        </div>
        <button onClick={() => setOpen(!open)} className="rounded-lg bg-white/10 px-3 py-2 text-lg" aria-label="Menu">
          {open ? "✕" : "☰"}
        </button>
      </header>

      <div className="mx-auto flex max-w-[1400px]">
        {/* Sidebar desktop */}
        <aside className="sticky top-0 hidden h-screen w-[280px] shrink-0 flex-col bg-[#1c1917] p-5 text-white lg:flex">
          <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-2xl shadow-lg">🏪</span>
            <div className="min-w-0">
              <p className="truncate font-extrabold">{shop?.nomBoutique || "Ma Boutique"}</p>
              <p className="text-xs text-amber-200/90">📒 Cahier de dettes + 🤖 rappels auto</p>
            </div>
          </div>

          <nav className="mt-6 space-y-1.5">
            {NAV.map((n) => {
              const active = pathname === n.href;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                    active ? "bg-amber-400 text-stone-900 shadow-lg" : "text-stone-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="text-lg">{n.icon}</span> {n.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-3">
            <div className={`rounded-2xl p-3.5 text-xs leading-relaxed ring-1 ${shop?.autoEnabled ? "bg-emerald-500/10 ring-emerald-400/30 text-emerald-100" : "bg-red-500/10 ring-red-400/30 text-red-100"}`}>
              <p className="flex items-center gap-2 font-bold">
                <span className={`h-2.5 w-2.5 rounded-full ${shop?.autoEnabled ? "bg-emerald-400 animate-pulse-soft" : "bg-red-400"}`} />
                {shop?.autoEnabled ? "Système auto ACTIF" : "Système auto PAUSE"}
              </p>
              <p className="mt-1 opacity-80">
                {shop?.autoEnabled
                  ? `Le système envoie seul les SMS/WhatsApp le jour J à ${shop?.heureEnvoi || "08:00"} + relances retard.`
                  : "Activez l'envoi auto dans Paramètres."}
              </p>
            </div>
            <p className="text-center text-[11px] text-stone-500">Fait pour les boutiquiers • 100% français</p>
          </div>
        </aside>

        {/* Menu mobile */}
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
            <div className="absolute left-0 top-0 h-full w-[280px] bg-[#1c1917] p-5 text-white animate-slide-in">
              <p className="font-extrabold">📒 Navigation</p>
              <nav className="mt-4 space-y-1.5">
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold ${pathname === n.href ? "bg-amber-400 text-stone-900" : "text-stone-300 hover:bg-white/10"}`}
                  >
                    <span className="text-lg">{n.icon}</span> {n.label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Contenu */}
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {autoPulse && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg animate-slide-in">
              <span className="text-xl">🤖</span> {autoPulse}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
