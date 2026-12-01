"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatMontant, formatDateFR, joursRestants } from "@/lib/utils";

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [dettes, setDettes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [s, d] = await Promise.all([
        fetch("/api/stats").then((r) => r.json()),
        fetch("/api/dettes?statut=actives").then((r) => r.json()),
      ]);
      setStats(s);
      setDettes(Array.isArray(d) ? d : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    load();
    const h = () => load();
    window.addEventListener("rappels-auto", h);
    return () => window.removeEventListener("rappels-auto", h);
  }, []);

  const seed = async () => {
    await fetch("/api/seed", { method: "POST" });
    load();
  };

  const checkNow = async () => {
    const r = await fetch("/api/rappels/check", { method: "POST" }).then((x) => x.json());
    alert(r.envoyes > 0 ? `🤖 ${r.envoyes} message(s) envoyé(s) automatiquement !` : "✅ Vérification faite : aucun nouveau message à envoyer.");
    load();
  };

  if (loading) return <p className="py-20 text-center text-stone-500">Chargement du cahier… 📒</p>;

  const enRetard = dettes.filter((d) => d.datePromesse < new Date().toISOString().slice(0, 10));
  const aujourdhui = dettes.filter((d) => d.datePromesse === new Date().toISOString().slice(0, 10));

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-700">Cahier de charge • Boutique</p>
          <h1 className="mt-1 text-2xl font-black sm:text-3xl">Bonjour, voici vos dettes d'aujourd'hui 👋</h1>
          <p className="mt-1 text-sm text-stone-600">
            Chaque client a promis une <b>date + heure</b> de paiement. Le système envoie <b>lui-même</b> les messages quand le jour arrive.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={checkNow} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-stone-800">
            🤖 Envoyer les rappels maintenant
          </button>
          <Link href="/dettes" className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-stone-900 shadow hover:bg-amber-300">
            ＋ Nouvelle dette
          </Link>
        </div>
      </div>

      {/* Cartes stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl bg-stone-900 p-4 text-white shadow-lg">
          <p className="text-xs font-semibold text-amber-200">💰 Total en dette</p>
          <p className="mt-1 text-2xl font-black">{formatMontant(stats?.totalEnDette || 0)}</p>
          <p className="mt-1 text-xs text-stone-400">{stats?.nbDettesActives || 0} dettes • {stats?.nbClientsEnDette || 0} débiteurs</p>
        </div>
        <div className="rounded-2xl bg-red-600 p-4 text-white shadow-lg">
          <p className="text-xs font-semibold text-red-100">⏰ En retard</p>
          <p className="mt-1 text-2xl font-black">{stats?.nbEnRetard || 0}</p>
          <p className="mt-1 text-xs text-red-100">{formatMontant(stats?.montantRetard || 0)} à récupérer vite</p>
        </div>
        <div className="rounded-2xl bg-amber-400 p-4 text-stone-900 shadow-lg">
          <p className="text-xs font-bold">🔔 Promis aujourd'hui</p>
          <p className="mt-1 text-2xl font-black">{stats?.nbAujourdhui || 0}</p>
          <p className="mt-1 text-xs font-semibold">{formatMontant(stats?.montantAujourdhui || 0)} attendus</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow ring-1 ring-stone-200">
          <p className="text-xs font-semibold text-stone-500">✅ Récupéré ce mois</p>
          <p className="mt-1 text-2xl font-black text-emerald-700">{formatMontant(stats?.recupereMois || 0)}</p>
          <p className="mt-1 text-xs text-stone-500">{stats?.nbRappels || 0} messages envoyés au total</p>
        </div>
      </div>

      {dettes.length === 0 && (
        <div className="rounded-3xl bg-white p-8 text-center shadow ring-1 ring-stone-200">
          <p className="text-5xl">📒</p>
          <h2 className="mt-3 text-xl font-black">Votre cahier est vide</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">Ajoutez votre premier client en dette avec sa date et son heure de promesse. Le système s'occupera des rappels.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/clients" className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white">＋ Ajouter un client</Link>
            <button onClick={seed} className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold ring-1 ring-stone-300 hover:bg-stone-50">✨ Charger un exemple</button>
          </div>
        </div>
      )}

      {/* Alertes */}
      {enRetard.length > 0 && (
        <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
          <p className="font-black text-red-800">🚨 {enRetard.length} client(s) en retard — le système les relance chaque jour :</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {enRetard.slice(0, 4).map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-sm">
                <div>
                  <p className="text-sm font-bold">{d.client?.nom} <span className="font-normal text-stone-500">• {d.client?.telephone}</span></p>
                  <p className="text-xs text-stone-600">Promis le {formatDateFR(d.datePromesse)} à {d.heurePromesse} • {d.description}</p>
                </div>
                <p className="whitespace-nowrap text-sm font-black text-red-700">{formatMontant(d.montantRestant)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Échéances aujourd'hui */}
        <div className="rounded-3xl bg-white p-5 shadow ring-1 ring-stone-200 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-black">🔔 Promesses d'aujourd'hui <span className="text-sm font-normal text-stone-500">avec heure exacte</span></h2>
            <Link href="/echeancier" className="text-sm font-bold text-amber-700 hover:underline">Voir l'échéancier →</Link>
          </div>
          {aujourdhui.length === 0 ? (
            <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">Aucune promesse pour aujourd'hui. Tranquille ! 😌</p>
          ) : (
            <div className="mt-3 space-y-2">
              {aujourdhui.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
                  <div>
                    <p className="font-bold">{d.client?.nom} <span className="text-xs font-normal text-stone-500">📞 {d.client?.telephone}</span></p>
                    <p className="text-xs text-stone-600">⏰ Doit payer à <b>{d.heurePromesse}</b> • {d.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-black text-white">{formatMontant(d.montantRestant)}</span>
                    <Link href={`/dettes?q=${encodeURIComponent(d.client?.nom || "")}`} className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold ring-1 ring-stone-300">Gérer</Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-6 font-black">📋 7 prochains jours</h2>
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {(stats?.prochains || []).map((p: any) => {
              const dt = new Date(p.date + "T12:00:00");
              const isToday = p.date === new Date().toISOString().slice(0, 10);
              return (
                <div key={p.date} className={`rounded-xl p-2 text-center text-xs ${isToday ? "bg-stone-900 text-white" : p.count > 0 ? "bg-amber-100 ring-1 ring-amber-300" : "bg-stone-50 text-stone-400"}`}>
                  <p className="font-bold">{dt.toLocaleDateString("fr-FR", { weekday: "short" })}</p>
                  <p className="text-lg font-black">{p.count}</p>
                  <p className="truncate text-[10px]">{p.montant > 0 ? `${Math.round(p.montant / 1000)}k` : "—"}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top débiteurs + comment ça marche */}
        <div className="space-y-4">
          <div className="rounded-3xl bg-white p-5 shadow ring-1 ring-stone-200">
            <h2 className="font-black">🏆 Plus gros débiteurs</h2>
            <div className="mt-3 space-y-2">
              {(stats?.topDebiteurs || []).map((t: any, i: number) => (
                <div key={t.clientId} className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-stone-100 text-sm font-black">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{t.nom}</p>
                    <p className="text-xs text-stone-500">{t.nb} dette(s)</p>
                  </div>
                  <p className="text-sm font-black">{formatMontant(t.montant)}</p>
                </div>
              ))}
              {(stats?.topDebiteurs || []).length === 0 && <p className="text-sm text-stone-500">Aucun débiteur. 🎉</p>}
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-stone-900 to-stone-800 p-5 text-white shadow-lg">
            <h2 className="font-black text-amber-300">🤖 Comment le système envoie seul ?</h2>
            <ol className="mt-3 space-y-2 text-sm leading-relaxed text-stone-200">
              <li><b className="text-white">1.</b> Vous notez la dette + <b className="text-white">date & heure promises</b> par le client.</li>
              <li><b className="text-white">2.</b> Le système surveille l'heure en continu.</li>
              <li><b className="text-white">3.</b> Le jour J (et chaque jour de retard), il <b className="text-white">envoie le message</b> au client et l'enregistre dans « Messages auto ».</li>
              <li><b className="text-white">4.</b> Vous pouvez aussi envoyer via <b className="text-white">WhatsApp / SMS</b> en 1 clic.</li>
            </ol>
            <Link href="/parametres" className="mt-4 block rounded-xl bg-amber-400 px-4 py-2.5 text-center text-sm font-black text-stone-900 hover:bg-amber-300">
              ⚙️ Régler les messages auto
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
