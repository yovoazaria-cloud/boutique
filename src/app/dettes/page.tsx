"use client";

import { useEffect, useState } from "react";
import { formatMontant, formatDateFR, statutEcheance, todayISO } from "@/lib/utils";
import EnvoyerMessageModal from "@/components/EnvoyerMessageModal";

type Client = { id: number; nom: string; telephone: string };

export default function DettesPage() {
  const [dettes, setDettes] = useState<any[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [filtre, setFiltre] = useState("actives");
  const [q, setQ] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [payFor, setPayFor] = useState<any>(null);
  const [payMontant, setPayMontant] = useState("");
  const [payMode, setPayMode] = useState("especes");
  const [editFor, setEditFor] = useState<any>(null);

  // Formulaire nouvelle dette
  const [fClient, setFClient] = useState("");
  const [fNewNom, setFNewNom] = useState("");
  const [fNewTel, setFNewTel] = useState("");
  const [fMontant, setFMontant] = useState("");
  const [fDesc, setFDesc] = useState("");
  const [fDate, setFDate] = useState(todayISO());
  const [fHeure, setFHeure] = useState("18:00");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [d, c] = await Promise.all([
      fetch(`/api/dettes?statut=${filtre}&q=${encodeURIComponent(q)}`).then((r) => r.json()),
      fetch("/api/clients").then((r) => r.json()),
    ]);
    setDettes(Array.isArray(d) ? d : []);
    setClients(Array.isArray(c) ? c : []);
  };

  useEffect(() => { load(); }, [filtre]);
  useEffect(() => {
    const t = setTimeout(load, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    const h = () => load();
    window.addEventListener("rappels-auto", h);
    return () => window.removeEventListener("rappels-auto", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtre, q]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 4000); };

  const creerDette = async (e: React.FormEvent) => {
    e.preventDefault();
    let clientId = Number(fClient);
    if (!clientId) {
      if (!fNewNom || !fNewTel) { flash("⚠️ Choisissez un client ou créez-en un (nom + téléphone)."); return; }
      const rc = await fetch("/api/clients", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: fNewNom, telephone: fNewTel }),
      }).then((r) => r.json());
      if (rc.error) { flash("❌ " + rc.error); return; }
      clientId = rc.id;
    }
    const res = await fetch("/api/dettes", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, montantInitial: Number(fMontant), description: fDesc, datePromesse: fDate, heurePromesse: fHeure }),
    }).then((r) => r.json());
    if (res.error) { flash("❌ " + res.error); return; }
    setShowAdd(false);
    setFMontant(""); setFDesc(""); setFClient(""); setFNewNom(""); setFNewTel("");
    flash(`✅ Dette enregistrée ! Le système enverra un message le ${fDate} à ${fHeure}.`);
    load();
  };

  const enregistrerPaiement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/paiements", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ detteId: payFor.id, montant: Number(payMontant), mode: payMode }),
    }).then((r) => r.json());
    if (res.error) { flash("❌ " + res.error); return; }
    setPayFor(null); setPayMontant("");
    flash(res.montantRestant <= 0 ? "🎉 Dette totalement soldée ! Bravo." : `✅ Paiement noté. Reste : ${formatMontant(res.montantRestant)}`);
    load();
  };

  const [envoyerPour, setEnvoyerPour] = useState<any>(null);
  const [msgStatus, setMsgStatus] = useState<any>(null);

  useEffect(() => {
    fetch("/api/messages/status").then((r) => r.json()).then(setMsgStatus).catch(() => {});
  }, []);

  const envoyerRappelAuto = async (dette: any) => {
    const res = await fetch("/api/rappels", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ detteId: dette.id, canal: "auto" }),
    }).then((r) => r.json());
    if (res.error) { flash("❌ " + res.error); return; }
    flash(`🤖 Rappel auto journalisé pour ${dette.client?.nom}.`);
    load();
  };

  const sauverPromesse = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/dettes/${editFor.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ datePromesse: editFor.datePromesse, heurePromesse: editFor.heurePromesse, description: editFor.description }),
    }).then((r) => r.json());
    if (res.error) { flash("❌ " + res.error); return; }
    setEditFor(null);
    flash("✅ Nouvelle promesse enregistrée. Le système suivra la nouvelle date + heure.");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">📒 Dettes & Prêts</h1>
          <p className="text-sm text-stone-600">Chaque ligne = un prêt avec <b>date + heure promises</b>. Le système envoie les messages tout seul.</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-stone-900 shadow hover:bg-amber-300">＋ Nouvelle dette</button>
      </div>

      {msg && <div className="rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white animate-slide-in">{msg}</div>}

      <div className="flex flex-wrap gap-2">
        {[["actives", "🟠 Actives"], ["retard", "🔴 En retard"], ["aujourdhui", "🔔 Aujourd'hui"], ["soldees", "🟢 Soldées"], ["toutes", "📋 Toutes"]].map(([v, l]) => (
          <button key={v} onClick={() => setFiltre(v)} className={`rounded-full px-4 py-2 text-sm font-bold ${filtre === v ? "bg-stone-900 text-white" : "bg-white ring-1 ring-stone-200 hover:bg-stone-50"}`}>{l}</button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Chercher nom, téléphone, article…" className="min-w-[220px] flex-1 rounded-full bg-white px-4 py-2 text-sm ring-1 ring-stone-200 outline-none focus:ring-2 focus:ring-amber-400" />
      </div>

      <div className="grid gap-3">
        {dettes.map((d) => {
          const st = statutEcheance(d.datePromesse, d.montantRestant);
          const tone = st.tone === "retard" ? "border-red-300 bg-red-50/60" : st.tone === "jourj" ? "border-amber-400 bg-amber-50" : st.tone === "solde" ? "border-emerald-200 bg-emerald-50/50" : "border-stone-200 bg-white";
          return (
            <div key={d.id} className={`rounded-2xl border-2 p-4 shadow-sm ${tone}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-black">{d.client?.nom || "Client"} <span className="ml-1 rounded-full bg-stone-900 px-2 py-0.5 text-[11px] font-bold text-white">📞 {d.client?.telephone}</span></p>
                  <p className="mt-1 text-sm text-stone-700">🛒 {d.description || "—"}</p>
                  <p className="mt-1 text-sm">
                    🗓️ Promis : <b>{formatDateFR(d.datePromesse)}</b> à <b className="rounded bg-stone-900 px-1.5 py-0.5 text-white">⏰ {d.heurePromesse}</b>
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${st.tone === "retard" ? "bg-red-600 text-white" : st.tone === "jourj" ? "bg-amber-400 text-stone-900" : st.tone === "solde" ? "bg-emerald-600 text-white" : "bg-stone-200"}`}>{st.label}</span>
                  </p>
                  <p className="mt-1 text-xs text-stone-500">Prêté : {formatMontant(d.montantInitial)} • Reste : <b>{formatMontant(d.montantRestant)}</b> • Emprunté le {formatDateFR(d.dateDette)}</p>
                </div>
                <div className="text-right">
                  <p className={`text-xl font-black ${d.montantRestant <= 0 ? "text-emerald-700" : "text-stone-900"}`}>{formatMontant(d.montantRestant)}</p>
                  {d.montantRestant > 0 && d.montantRestant < d.montantInitial && <p className="text-xs font-bold text-emerald-700">Partiellement payé</p>}
                  {d.montantRestant <= 0 && <p className="text-xs font-black text-emerald-700">✅ SOLDÉE</p>}
                </div>
              </div>
              {d.montantRestant > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-dashed border-stone-300 pt-3">
                  <button onClick={() => { setPayFor(d); setPayMontant(String(d.montantRestant)); }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-500">💵 Encaisser</button>
                  <button onClick={() => setEnvoyerPour(d)} className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-black text-white hover:brightness-95">
                    📨 Envoyer WhatsApp / SMS {msgStatus?.mode === "reel" ? "🚀" : ""}
                  </button>
                  <button onClick={() => envoyerRappelAuto(d)} className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-stone-700">🤖 Rappel auto</button>
                  <button onClick={() => setEditFor({ ...d })} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold ring-1 ring-stone-300 hover:bg-stone-50">✏️ Changer date/heure</button>
                </div>
              )}
            </div>
          );
        })}
        {dettes.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500 ring-1 ring-stone-200">Aucune dette dans ce filtre. 🎉</p>}
      </div>

      {/* Modal nouvelle dette */}
      {showAdd && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <form onSubmit={creerDette} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl animate-slide-in max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-black">＋ Nouvelle dette <span className="text-sm font-normal text-stone-500">avec promesse datée</span></h2>
            <label className="mt-4 block text-xs font-bold uppercase text-stone-500">Client existant</label>
            <select value={fClient} onChange={(e) => setFClient(e.target.value)} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200">
              <option value="">— Choisir —</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.nom} • {c.telephone}</option>)}
            </select>
            <p className="mt-3 text-xs font-bold text-stone-500">OU CRÉER UN CLIENT VITE :</p>
            <div className="grid grid-cols-2 gap-2">
              <input value={fNewNom} onChange={(e) => setFNewNom(e.target.value)} placeholder="Nom du client" className="rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
              <input value={fNewTel} onChange={(e) => setFNewTel(e.target.value)} placeholder="Téléphone (ex: 77…)" className="rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold">Montant prêté (F) *</label>
                <input required type="number" min={100} value={fMontant} onChange={(e) => setFMontant(e.target.value)} placeholder="ex: 10000" className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
              </div>
              <div>
                <label className="text-xs font-bold">Articles / motif</label>
                <input value={fDesc} onChange={(e) => setFDesc(e.target.value)} placeholder="Riz, huile, sucre…" className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
              <div>
                <label className="text-xs font-black text-amber-800">📅 Date promise *</label>
                <input required type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className="mt-1 w-full rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-amber-300" />
              </div>
              <div>
                <label className="text-xs font-black text-amber-800">⏰ Heure promise *</label>
                <input required type="time" value={fHeure} onChange={(e) => setFHeure(e.target.value)} className="mt-1 w-full rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-amber-300" />
              </div>
              <p className="col-span-2 text-[11px] text-amber-800">🤖 Le client dit « je paie ce jour à cette heure » → le système enverra le message automatiquement.</p>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="flex-1 rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-bold">Annuler</button>
              <button className="flex-1 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-stone-900">✅ Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal paiement */}
      {payFor && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <form onSubmit={enregistrerPaiement} className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl animate-slide-in">
            <h2 className="font-black">💵 Paiement de {payFor.client?.nom}</h2>
            <p className="text-sm text-stone-600">Reste dû : <b>{formatMontant(payFor.montantRestant)}</b></p>
            <label className="mt-3 block text-xs font-bold">Montant reçu (F)</label>
            <input required type="number" min={100} max={payFor.montantRestant} value={payMontant} onChange={(e) => setPayMontant(e.target.value)} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-lg font-black ring-1 ring-stone-200" />
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[["especes", "💵 Espèces"], ["wave", "🌊 Wave"], ["orange", "🟠 OM"]].map(([v, l]) => (
                <button type="button" key={v} onClick={() => setPayMode(v)} className={`rounded-lg px-2 py-2 text-xs font-bold ${payMode === v ? "bg-stone-900 text-white" : "bg-stone-100"}`}>{l}</button>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setPayFor(null)} className="flex-1 rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-bold">Annuler</button>
              <button className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white">✅ Valider</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal changer promesse */}
      {editFor && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <form onSubmit={sauverPromesse} className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl animate-slide-in">
            <h2 className="font-black">✏️ Nouvelle promesse</h2>
            <p className="text-sm text-stone-600">{editFor.client?.nom} — « je paierai… »</p>
            <label className="mt-3 block text-xs font-bold">📅 Nouvelle date</label>
            <input type="date" value={editFor.datePromesse} onChange={(e) => setEditFor({ ...editFor, datePromesse: e.target.value })} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            <label className="mt-2 block text-xs font-bold">⏰ Nouvelle heure</label>
            <input type="time" value={editFor.heurePromesse} onChange={(e) => setEditFor({ ...editFor, heurePromesse: e.target.value })} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            <label className="mt-2 block text-xs font-bold">🛒 Détails</label>
            <input value={editFor.description || ""} onChange={(e) => setEditFor({ ...editFor, description: e.target.value })} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setEditFor(null)} className="flex-1 rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-bold">Annuler</button>
              <button className="flex-1 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-black text-white">✅ Sauver</button>
            </div>
          </form>
        </div>
      )}

      {envoyerPour && (
        <EnvoyerMessageModal
          dette={envoyerPour}
          onClose={() => setEnvoyerPour(null)}
          onSent={(m) => { flash(m); setEnvoyerPour(null); load(); }}
        />
      )}
    </div>
  );
}
