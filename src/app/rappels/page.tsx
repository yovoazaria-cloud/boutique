"use client";

import { useEffect, useState } from "react";
import { waLink, smsLink } from "@/lib/utils";
import EnvoyerMessageModal from "@/components/EnvoyerMessageModal";

const CANAL_STYLE: Record<string, string> = {
  auto: "bg-stone-900 text-white",
  whatsapp: "bg-[#25D366] text-white",
  sms: "bg-sky-600 text-white",
  manuel: "bg-amber-400 text-stone-900",
};

const STATUT_STYLE: Record<string, string> = {
  envoye: "bg-emerald-600 text-white",
  "manuel-a-confirmer": "bg-amber-400 text-stone-900",
  echec: "bg-red-600 text-white",
};

export default function RappelsPage() {
  const [rappels, setRappels] = useState<any[]>([]);
  const [shop, setShop] = useState<any>(null);
  const [msgStatus, setMsgStatus] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [renvoyer, setRenvoyer] = useState<any>(null);
  const [dettesMap, setDettesMap] = useState<Map<number, any>>(new Map());

  const load = async () => {
    const [r, s, st, d] = await Promise.all([
      fetch("/api/rappels").then((x) => x.json()),
      fetch("/api/parametres").then((x) => x.json()),
      fetch("/api/messages/status").then((x) => x.json()).catch(() => null),
      fetch("/api/dettes?statut=toutes").then((x) => x.json()).catch(() => []),
    ]);
    setRappels(Array.isArray(r) ? r : []);
    setShop(s);
    setMsgStatus(st);
    if (Array.isArray(d)) setDettesMap(new Map(d.map((x: any) => [x.id, x])));
  };

  useEffect(() => {
    load();
    const h = () => load();
    window.addEventListener("rappels-auto", h);
    return () => window.removeEventListener("rappels-auto", h);
  }, []);

  const verifier = async () => {
    const r = await fetch("/api/rappels/check", { method: "POST" }).then((x) => x.json());
    if (r.envoyes > 0) {
      const reel = r.modeReel ? "🚀 envoyés RÉELLEMENT sur les téléphones" : "📝 préparés (mode 1-clic)";
      setMsg(`🤖 ${r.envoyes} message(s) ${reel} via ${r.canalAuto || "auto"} !`);
    } else {
      setMsg("✅ Système à jour : aucun nouveau message à envoyer.");
    }
    setTimeout(() => setMsg(null), 6000);
    load();
  };

  const renvoyerReel = async (r: any, canal: "sms" | "whatsapp") => {
    if (!r.detteId) return;
    const res = await fetch("/api/messages/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ detteId: r.detteId, canal, message: r.message }),
    }).then((x) => x.json());
    setMsg(res.ok ? `✅ Renvoyé réellement via ${canal} au ${res.to} !` : `⚠️ ${res.erreur || res.error}`);
    setTimeout(() => setMsg(null), 5000);
    load();
  };

  const nbAuto = rappels.filter((r) => r.canal === "auto").length;
  const nbReel = rappels.filter((r) => r.sidExterne).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">💬 Messages WhatsApp / SMS</h1>
          <p className="text-sm text-stone-600">
            {msgStatus?.mode === "reel"
              ? <>🚀 <b>Envoi RÉEL actif</b> : chaque message part vraiment sur le téléphone du client.</>
              : <>👆 <b>Mode 1-clic</b> : ouvrez WhatsApp/SMS et validez. Passez en <b>réel</b> dans ⚙️ Paramètres.</>}
          </p>
        </div>
        <button onClick={verifier} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white">🤖 Vérifier & envoyer maintenant</button>
      </div>

      {msg && <div className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white">{msg}</div>}

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-stone-900 p-4 text-white">
          <p className="text-xs text-stone-400">🤖 Par le système</p>
          <p className="text-3xl font-black">{nbAuto}</p>
        </div>
        <div className="rounded-2xl bg-emerald-600 p-4 text-white">
          <p className="text-xs text-emerald-100">🚀 Envoyés réellement</p>
          <p className="text-3xl font-black">{nbReel}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
          <p className="text-xs text-stone-500">📨 Total messages</p>
          <p className="text-3xl font-black">{rappels.length}</p>
        </div>
        <div className={`rounded-2xl p-4 ring-1 ${shop?.autoEnabled ? "bg-emerald-50 ring-emerald-300" : "bg-red-50 ring-red-300"}`}>
          <p className="text-xs font-bold">{shop?.autoEnabled ? "🟢 Pilote auto ACTIF" : "🔴 Pilote auto PAUSE"}</p>
          <p className="mt-1 text-xs text-stone-600">Canal auto : <b>{msgStatus?.whatsappReady ? "💚 WhatsApp réel" : msgStatus?.smsReady ? "📩 SMS réel" : "📝 journal seul"}</b></p>
        </div>
      </div>

      <div className="space-y-2">
        {rappels.map((r) => (
          <div key={r.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${CANAL_STYLE[r.canal] || "bg-stone-200"}`}>
                {r.canal === "auto" ? "🤖 AUTO" : r.canal === "whatsapp" ? "💚 WhatsApp" : r.canal === "sms" ? "📩 SMS" : "✋ Manuel"}
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${STATUT_STYLE[r.statut] || "bg-stone-100"}`}>
                {r.statut === "envoye" ? (r.sidExterne ? "🚀 Envoyé réel" : "✅ Envoyé") : r.statut === "echec" ? "❌ Échec" : "📝 À confirmer"}
              </span>
              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-bold">
                {r.type === "jour-j" ? "🔔 Jour J" : r.type === "retard" ? "🚨 Retard" : r.type === "avant" ? "⏳ Avant échéance" : "✋ Manuel"}
              </span>
              <span className="text-xs text-stone-500">📅 {new Date(r.dateEnvoyee).toLocaleString("fr-FR")}</span>
              <span className="ml-auto text-sm font-black">{r.client?.nom} • {r.client?.telephone}</span>
            </div>
            <p className="mt-2 rounded-xl bg-stone-50 p-3 text-sm leading-relaxed ring-1 ring-stone-100">💬 « {r.message} »</p>
            {(r.destinataire || r.sidExterne || r.erreur) && (
              <p className="mt-1 text-[11px] text-stone-500">
                {r.destinataire ? `📞 ${r.destinataire} ` : ""}{r.sidExterne ? `• SID ${r.sidExterne} ` : ""}{r.erreur ? `• ⚠️ ${r.erreur}` : ""}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {msgStatus?.mode === "reel" && r.detteId ? (
                <>
                  <button onClick={() => renvoyerReel(r, "whatsapp")} disabled={!msgStatus?.whatsappReady} className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-black text-white disabled:opacity-40">🚀 Renvoyer WhatsApp réel</button>
                  <button onClick={() => renvoyerReel(r, "sms")} disabled={!msgStatus?.smsReady} className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-black text-white disabled:opacity-40">🚀 Renvoyer SMS réel</button>
                </>
              ) : null}
              {r.client?.telephone && (
                <>
                  <a href={waLink(r.client.telephone, r.message)} target="_blank" className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold ring-1 ring-stone-300">↗️ WhatsApp 1-clic</a>
                  <a href={smsLink(r.client.telephone, r.message)} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold ring-1 ring-stone-300">↗️ SMS 1-clic</a>
                </>
              )}
              {r.dette && (
                <button
                  onClick={() => {
                    const full = dettesMap.get(r.detteId);
                    setRenvoyer(full || { ...r.dette, client: r.client });
                  }}
                  className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-white"
                >
                  📨 Nouveau message
                </button>
              )}
            </div>
          </div>
        ))}
        {rappels.length === 0 && (
          <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-stone-200">
            <p className="text-4xl">💬</p>
            <p className="mt-2 font-black">Aucun message pour l'instant</p>
            <p className="text-sm text-stone-500">Dès qu'une promesse arrive à échéance, le système enverra le message ici automatiquement.</p>
            <button onClick={verifier} className="mt-3 rounded-xl bg-stone-900 px-4 py-2 text-sm font-bold text-white">🤖 Lancer une vérification</button>
          </div>
        )}
      </div>

      {renvoyer && (
        <EnvoyerMessageModal
          dette={renvoyer}
          onClose={() => setRenvoyer(null)}
          onSent={(m) => { setMsg(m); setRenvoyer(null); setTimeout(() => setMsg(null), 5000); load(); }}
        />
      )}
    </div>
  );
}
