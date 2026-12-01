"use client";

import { useEffect, useState } from "react";
import { formatMontant, formatDateFR } from "@/lib/utils";

export default function Echeancier() {
  const [dettes, setDettes] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/dettes?statut=actives").then((r) => r.json()).then((d) => setDettes(Array.isArray(d) ? d : []));
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const sorted = [...dettes].sort((a, b) => (a.datePromesse + a.heurePromesse).localeCompare(b.datePromesse + b.heurePromesse));

  // Grouper par date
  const groupes = new Map<string, any[]>();
  for (const d of sorted) {
    if (!groupes.has(d.datePromesse)) groupes.set(d.datePromesse, []);
    groupes.get(d.datePromesse)!.push(d);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black">🗓️ Échéancier des promesses</h1>
        <p className="text-sm text-stone-600">Toutes les promesses « je paie le … à … » triées par date + heure. Le système envoie les messages à chaque échéance.</p>
      </div>

      <div className="space-y-3">
        {[...groupes.entries()].map(([date, list]) => {
          const isPast = date < today;
          const isToday = date === today;
          const total = list.reduce((s: number, d: any) => s + d.montantRestant, 0);
          // Trier par heure dans le jour
          list.sort((a: any, b: any) => a.heurePromesse.localeCompare(b.heurePromesse));
          return (
            <div key={date} className={`overflow-hidden rounded-2xl ring-2 ${isToday ? "bg-white ring-amber-400 shadow-lg" : isPast ? "bg-white ring-red-200" : "bg-white ring-stone-200"}`}>
              <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${isToday ? "bg-stone-900 text-white" : isPast ? "bg-red-600 text-white" : "bg-stone-100"}`}>
                <p className="font-black">
                  {isToday ? "🔔 AUJOURD'HUI — " : isPast ? "🚨 EN RETARD — " : "📅 "}
                  {formatDateFR(date)}
                </p>
                <p className="text-sm font-bold">{list.length} promesse(s) • {formatMontant(total)}</p>
              </div>
              <div className="divide-y divide-dashed divide-stone-200">
                {list.map((d: any, i: number) => (
                  <div key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                    <span className="grid h-9 w-14 place-items-center rounded-xl bg-stone-900 text-xs font-black text-white">⏰ {d.heurePromesse}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{d.client?.nom} <span className="font-normal text-stone-500">• {d.client?.telephone}</span></p>
                      <p className="truncate text-xs text-stone-600">🛒 {d.description}</p>
                    </div>
                    <span className="text-sm font-black">{formatMontant(d.montantRestant)}</span>
                    {i === 0 && <span className="hidden text-lg sm:block">↓</span>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {groupes.size === 0 && <p className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500 ring-1 ring-stone-200">Aucune promesse en cours. 🎉</p>}
      </div>
    </div>
  );
}
