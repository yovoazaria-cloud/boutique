"use client";

import { useEffect, useState } from "react";
import { formatMontant } from "@/lib/utils";

export default function ClientsPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [show, setShow] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [nom, setNom] = useState("");
  const [tel, setTel] = useState("");
  const [adresse, setAdresse] = useState("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const r = await fetch(`/api/clients?q=${encodeURIComponent(q)}`).then((x) => x.json());
    setClients(Array.isArray(r) ? r : []);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { const t = setTimeout(load, 400); return () => clearTimeout(t); }, [q]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 3500); };

  const creer = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/clients", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nom, telephone: tel, adresse, notes }),
    }).then((x) => x.json());
    if (r.error) { flash("❌ " + r.error); return; }
    setShow(false); setNom(""); setTel(""); setAdresse(""); setNotes("");
    flash("✅ Client ajouté au cahier !");
    load();
  };

  const voir = async (id: number) => {
    const r = await fetch(`/api/clients/${id}`).then((x) => x.json());
    setDetail(r);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">👥 Clients</h1>
          <p className="text-sm text-stone-600">Tous ceux qui prennent à crédit chez vous, avec leur téléphone pour les messages auto.</p>
        </div>
        <button onClick={() => setShow(true)} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white">＋ Nouveau client</button>
      </div>

      {msg && <div className="rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white">{msg}</div>}

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Chercher un client…" className="w-full rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-stone-200 outline-none focus:ring-2 focus:ring-amber-400" />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {clients.map((c) => (
          <div key={c.id} className="rounded-2xl bg-white p-4 shadow ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-amber-200 to-orange-300 text-xl font-black">{c.nom.charAt(0).toUpperCase()}</span>
                <div>
                  <p className="font-black leading-tight">{c.nom}</p>
                  <p className="text-xs text-stone-500">📞 {c.telephone} {c.adresse ? `• 📍 ${c.adresse}` : ""}</p>
                </div>
              </div>
              {c.enRetard && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-black text-white">RETARD</span>}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2">
              <span className="text-xs font-semibold text-stone-500">{c.nbDettes} dette(s) active(s)</span>
              <span className={`text-sm font-black ${c.totalDette > 0 ? "text-red-700" : "text-emerald-700"}`}>{c.totalDette > 0 ? formatMontant(c.totalDette) : "✅ À jour"}</span>
            </div>
            <button onClick={() => voir(c.id)} className="mt-3 w-full rounded-xl bg-stone-900 px-3 py-2 text-xs font-bold text-white hover:bg-stone-700">📖 Ouvrir sa page du cahier</button>
          </div>
        ))}
      </div>
      {clients.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500 ring-1 ring-stone-200">Aucun client. Ajoutez votre premier client ! 👥</p>}

      {show && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <form onSubmit={creer} className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl animate-slide-in">
            <h2 className="font-black">＋ Nouveau client</h2>
            <label className="mt-3 block text-xs font-bold">Nom complet *</label>
            <input required value={nom} onChange={(e) => setNom(e.target.value)} placeholder="ex: Awa Diallo" className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            <label className="mt-2 block text-xs font-bold">Téléphone * <span className="font-normal text-stone-500">(pour recevoir les messages auto)</span></label>
            <input required value={tel} onChange={(e) => setTel(e.target.value)} placeholder="ex: 77 123 45 67" className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            <label className="mt-2 block text-xs font-bold">Quartier / adresse</label>
            <input value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="ex: Pikine" className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            <label className="mt-2 block text-xs font-bold">Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ex: Cliente fidèle" className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setShow(false)} className="flex-1 rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-bold">Annuler</button>
              <button className="flex-1 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-black text-white">✅ Ajouter</button>
            </div>
          </form>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl animate-slide-in scrollbar-thin">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-black">{detail.client.nom}</h2>
                <p className="text-sm text-stone-500">📞 {detail.client.telephone} {detail.client.adresse ? `• 📍 ${detail.client.adresse}` : ""}</p>
              </div>
              <button onClick={() => setDetail(null)} className="rounded-lg bg-stone-100 px-2.5 py-1 font-bold">✕</button>
            </div>
            <h3 className="mt-4 text-sm font-black">📒 Ses dettes</h3>
            <div className="mt-2 space-y-2">
              {(detail.dettes || []).map((d: any) => (
                <div key={d.id} className={`rounded-xl p-3 text-sm ring-1 ${d.montantRestant > 0 ? "bg-amber-50 ring-amber-200" : "bg-emerald-50 ring-emerald-200"}`}>
                  <p className="font-bold">{d.description} — {formatMontant(d.montantInitial)}</p>
                  <p className="text-xs text-stone-600">Reste : <b>{formatMontant(d.montantRestant)}</b> • Promis le {d.datePromesse} à {d.heurePromesse} • {d.statut}</p>
                </div>
              ))}
              {(detail.dettes || []).length === 0 && <p className="text-sm text-stone-500">Aucune dette enregistrée.</p>}
            </div>
            <h3 className="mt-4 text-sm font-black">💬 Messages envoyés ({(detail.rappels || []).length})</h3>
            <div className="mt-2 space-y-2">
              {(detail.rappels || []).slice(0, 10).map((r: any) => (
                <div key={r.id} className="rounded-xl bg-stone-50 p-3 text-xs ring-1 ring-stone-200">
                  <p className="font-bold">[{r.type}] via {r.canal} • {new Date(r.dateEnvoyee).toLocaleString("fr-FR")}</p>
                  <p className="mt-1">{r.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
