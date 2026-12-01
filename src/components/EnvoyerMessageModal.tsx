"use client";

import { useEffect, useState } from "react";
import { normalizePhone } from "@/lib/messaging";

export default function EnvoyerMessageModal({
  dette,
  onClose,
  onSent,
}: {
  dette: any;
  onClose: () => void;
  onSent: (msg: string) => void;
}) {
  const [canal, setCanal] = useState<"whatsapp" | "sms">("whatsapp");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    fetch("/api/messages/status").then((r) => r.json()).then(setStatus).catch(() => {});
    // Pré-remplir avec le modèle
    fetch("/api/parametres").then((r) => r.json()).then((shop) => {
      const tpl: string = shop?.messageTemplate || "";
      const nom = dette?.client?.nom || "cher client";
      const mr = new Intl.NumberFormat("fr-FR").format(dette?.montantRestant || 0) + " F";
      const mi = new Intl.NumberFormat("fr-FR").format(dette?.montantInitial || 0) + " F";
      const desc = dette?.description || "achat à crédit";
      const date = dette?.datePromesse ? new Date(dette.datePromesse + "T12:00:00").toLocaleDateString("fr-FR") : "";
      let m = tpl
        .split("{nom_client}").join(nom)
        .split("{montant_restant}").join(mr)
        .split("{montant_initial}").join(mi)
        .split("{description}").join(desc)
        .split("{date}").join(date)
        .split("{heure}").join(dette?.heurePromesse || "")
        .split("{boutique}").join(shop?.nomBoutique || "la boutique")
        .split("{tel_boutique}").join(shop?.telephone || "");
      setMessage(m);
    });
  }, [dette]);

  const tel = dette?.client?.telephone || "";
  const toIntl = tel ? normalizePhone(tel, status?.indicatifPays || "221") : "";

  const envoyerReel = async () => {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ detteId: dette.id, canal, message }),
      }).then((r) => r.json());
      setResult(res);
      if (res.ok) {
        onSent(`✅ ${canal === "whatsapp" ? "WhatsApp" : "SMS"} envoyé réellement au ${res.to} !`);
      } else if (res.mode === "manuel") {
        // reste en manuel
      } else if (res.error) {
        onSent("❌ " + res.error);
      }
    } catch (e: any) {
      setResult({ ok: false, erreur: "Erreur réseau" });
    }
    setSending(false);
  };

  const ouvrirManuel = (kind: "wa" | "sms") => {
    const url =
      kind === "wa"
        ? `https://wa.me/${(tel || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`
        : `sms:${tel}?body=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
    // Journaliser comme manuel
    fetch("/api/rappels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ detteId: dette.id, canal: kind === "wa" ? "whatsapp" : "sms", message }),
    }).catch(() => {});
    onSent(`📨 ${kind === "wa" ? "WhatsApp" : "SMS"} ouvert — message journalisé. Validez l'envoi dans l'app qui s'ouvre.`);
  };

  const reelPossible =
    status && status.provider === "twilio" && (canal === "sms" ? status.smsReady : status.whatsappReady);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl animate-slide-in scrollbar-thin">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-black">📨 Envoyer à {dette?.client?.nom}</h2>
            <p className="text-sm text-stone-500">📞 {tel} <span className="text-stone-400">→ {toIntl}</span></p>
          </div>
          <button onClick={onClose} className="rounded-lg bg-stone-100 px-2.5 py-1 font-bold">✕</button>
        </div>

        {/* Choix canal */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => setCanal("whatsapp")}
            className={`rounded-2xl px-4 py-3 text-sm font-black ring-2 ${canal === "whatsapp" ? "bg-[#25D366] text-white ring-[#25D366]" : "bg-white ring-stone-200"}`}
          >
            💚 WhatsApp
            <span className="block text-[11px] font-normal opacity-80">
              {status?.whatsappReady ? "✅ Envoi réel actif" : "👆 1 clic"}
            </span>
          </button>
          <button
            onClick={() => setCanal("sms")}
            className={`rounded-2xl px-4 py-3 text-sm font-black ring-2 ${canal === "sms" ? "bg-sky-600 text-white ring-sky-600" : "bg-white ring-stone-200"}`}
          >
            📩 SMS
            <span className="block text-[11px] font-normal opacity-80">
              {status?.smsReady ? "✅ Envoi réel actif" : "👆 1 clic"}
            </span>
          </button>
        </div>

        <label className="mt-4 block text-xs font-bold uppercase text-stone-500">Message à envoyer</label>
        <textarea
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1 w-full rounded-2xl bg-stone-50 p-3 text-sm leading-relaxed ring-1 ring-stone-200 outline-none focus:ring-2 focus:ring-amber-400"
        />
        <p className="mt-1 text-right text-[11px] text-stone-400">{message.length} caractères • {Math.ceil(message.length / 160)} SMS</p>

        {status && !reelPossible && (
          <div className="mt-3 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-300">
            📌 <b>Envoi en 1 clic</b> : le message s'ouvrira dans {canal === "whatsapp" ? "WhatsApp" : "l'app SMS"} — vous n'aurez qu'à appuyer sur « Envoyer ».
            Pour un <b>envoi 100% automatique sans toucher le téléphone</b>, configurez Twilio dans ⚙️ Paramètres.
          </div>
        )}
        {reelPossible && (
          <div className="mt-3 rounded-2xl bg-emerald-50 p-3 text-xs text-emerald-900 ring-1 ring-emerald-300">
            🤖 <b>Envoi réel activé</b> : le message partira directement sur le téléphone du client via Twilio, même si vous fermez l'appli.
          </div>
        )}

        {result && !result.ok && result.erreur && (
          <div className="mt-3 rounded-2xl bg-red-50 p-3 text-xs text-red-800 ring-1 ring-red-200">⚠️ {result.erreur}</div>
        )}
        {result?.ok && (
          <div className="mt-3 rounded-2xl bg-emerald-600 p-3 text-xs font-bold text-white">
            ✅ Envoyé ! SID : {result.sid} → {result.to}
          </div>
        )}

        <div className="mt-4 space-y-2">
          {reelPossible ? (
            <button
              onClick={envoyerReel}
              disabled={sending || !message}
              className="w-full rounded-2xl bg-stone-900 px-4 py-3 text-sm font-black text-white hover:bg-stone-700 disabled:opacity-50"
            >
              {sending ? "⏳ Envoi en cours…" : `🚀 Envoyer réellement via ${canal === "whatsapp" ? "WhatsApp" : "SMS"}`}
            </button>
          ) : (
            <button
              onClick={envoyerReel}
              disabled={sending}
              className="w-full rounded-2xl bg-stone-900 px-4 py-3 text-sm font-black text-white hover:bg-stone-700 disabled:opacity-50"
            >
              {sending ? "⏳ Préparation…" : "📝 Préparer + journaliser"}
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => ouvrirManuel("wa")} className="rounded-2xl bg-[#25D366] px-4 py-2.5 text-sm font-black text-white">
              💚 Ouvrir WhatsApp
            </button>
            <button onClick={() => ouvrirManuel("sms")} className="rounded-2xl bg-sky-600 px-4 py-2.5 text-sm font-black text-white">
              📩 Ouvrir SMS
            </button>
          </div>
          {result && !result.ok && (result.waUrl || result.smsUrl) && (
            <div className="grid grid-cols-2 gap-2">
              <a href={result.waUrl} target="_blank" className="rounded-2xl bg-white px-4 py-2.5 text-center text-sm font-bold ring-1 ring-stone-300">↗️ wa.me prêt</a>
              <a href={result.smsUrl} className="rounded-2xl bg-white px-4 py-2.5 text-center text-sm font-bold ring-1 ring-stone-300">↗️ sms: prêt</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
