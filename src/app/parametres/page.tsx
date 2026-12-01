"use client";

import { useEffect, useState } from "react";
import { formatMontant, formatDateShort } from "@/lib/utils";

export default function ParametresPage() {
  const [shop, setShop] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [msgStatus, setMsgStatus] = useState<any>(null);
  const [testTel, setTestTel] = useState("");
  const [testCanal, setTestCanal] = useState<"whatsapp" | "sms">("whatsapp");
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [showToken, setShowToken] = useState(false);

  const load = async () => {
    const s = await fetch("/api/parametres").then((r) => r.json());
    setShop(s);
    const st = await fetch("/api/messages/status").then((r) => r.json());
    setMsgStatus(st);
  };

  useEffect(() => {
    load();
  }, []);

  const sauver = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/parametres", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(shop),
    }).then((x) => x.json());
    setShop(r);
    const st = await fetch("/api/messages/status").then((x) => x.json());
    setMsgStatus(st);
    setMsg("✅ Paramètres enregistrés ! Le système utilisera ces réglages pour les prochains messages.");
    setTimeout(() => setMsg(null), 4000);
  };

  const tester = async () => {
    if (!testTel) { setTestResult({ ok: false, erreur: "Entrez votre numéro pour recevoir le test." }); return; }
    setTestBusy(true);
    setTestResult(null);
    try {
      const r = await fetch("/api/messages/test", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telephone: testTel, canal: testCanal }),
      }).then((x) => x.json());
      setTestResult(r);
    } catch {
      setTestResult({ ok: false, erreur: "Erreur réseau." });
    }
    setTestBusy(false);
  };

  if (!shop) return <p className="py-20 text-center text-stone-500">Chargement…</p>;

  const exemple = (shop.messageTemplate || "")
    .split("{nom_client}").join("Awa Diallo")
    .split("{montant_restant}").join(formatMontant(15000))
    .split("{montant_initial}").join(formatMontant(15000))
    .split("{description}").join("Riz 25kg + huile")
    .split("{date}").join(formatDateShort(new Date().toISOString().slice(0, 10)))
    .split("{heure}").join("18:00")
    .split("{boutique}").join(shop.nomBoutique || "Ma Boutique")
    .split("{tel_boutique}").join(shop.telephone || "");

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-black">⚙️ Paramètres de la boutique</h1>
        <p className="text-sm text-stone-600">Nom, message automatique, et surtout <b>envoi réel WhatsApp / SMS</b>. 🤖📨</p>
      </div>

      {msg && <div className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white">{msg}</div>}

      {/* État envoi */}
      <div className={`rounded-2xl p-4 ring-2 ${msgStatus?.mode === "reel" ? "bg-emerald-50 ring-emerald-400" : "bg-amber-50 ring-amber-300"}`}>
        <p className="font-black">
          {msgStatus?.mode === "reel"
            ? "🚀 Envoi RÉEL actif — les messages partent vraiment sur les téléphones"
            : "👆 Mode 1-clic — les messages s'ouvrent dans WhatsApp/SMS, à valider à la main"}
        </p>
        <p className="mt-1 text-xs text-stone-600">
          Fournisseur : <b>{msgStatus?.provider || "manuel"}</b> • WhatsApp : {msgStatus?.whatsappReady ? "✅ prêt" : "❌ non configuré"} • SMS : {msgStatus?.smsReady ? "✅ prêt" : "❌ non configuré"}
        </p>
      </div>

      <form onSubmit={sauver} className="space-y-4 rounded-3xl bg-white p-6 shadow ring-1 ring-stone-200">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold">🏪 Nom de la boutique</label>
            <input value={shop.nomBoutique || ""} onChange={(e) => setShop({ ...shop, nomBoutique: e.target.value })} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
          </div>
          <div>
            <label className="text-xs font-bold">👤 Boutiquier</label>
            <input value={shop.proprietaire || ""} onChange={(e) => setShop({ ...shop, proprietaire: e.target.value })} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
          </div>
          <div>
            <label className="text-xs font-bold">📞 Téléphone boutique</label>
            <input value={shop.telephone || ""} onChange={(e) => setShop({ ...shop, telephone: e.target.value })} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
          </div>
          <div>
            <label className="text-xs font-bold">📍 Adresse</label>
            <input value={shop.adresse || ""} onChange={(e) => setShop({ ...shop, adresse: e.target.value })} className="mt-1 w-full rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
          </div>
        </div>

        <div className={`rounded-2xl p-4 ring-2 ${shop.autoEnabled ? "bg-emerald-50 ring-emerald-400" : "bg-red-50 ring-red-300"}`}>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="font-black">{shop.autoEnabled ? "🤖 Envoi automatique ACTIVÉ" : "⏸️ Envoi automatique en PAUSE"}</span>
              <span className="block text-xs text-stone-600">Le système envoie lui-même les messages le jour J et en cas de retard.</span>
            </span>
            <button type="button" onClick={() => setShop({ ...shop, autoEnabled: !shop.autoEnabled })} className={`relative h-8 w-14 shrink-0 rounded-full transition ${shop.autoEnabled ? "bg-emerald-500" : "bg-stone-300"}`}>
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${shop.autoEnabled ? "left-7" : "left-1"}`} />
            </button>
          </label>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-bold">⏳ Jours avant</label>
              <input type="number" min={0} max={7} value={shop.rappelAvantJours ?? 2} onChange={(e) => setShop({ ...shop, rappelAvantJours: Number(e.target.value) })} className="mt-1 w-full rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            </div>
            <div>
              <label className="text-xs font-bold">⏰ Heure d'envoi</label>
              <input type="time" value={shop.heureEnvoi || "08:00"} onChange={(e) => setShop({ ...shop, heureEnvoi: e.target.value })} className="mt-1 w-full rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            </div>
            <div>
              <label className="text-xs font-bold">🌍 Indicatif pays</label>
              <input value={shop.indicatifPays || "221"} onChange={(e) => setShop({ ...shop, indicatifPays: e.target.value })} placeholder="221" className="mt-1 w-full rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-stone-200" />
            </div>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">Indicatif : 221 Sénégal • 223 Mali • 225 Côte d'Ivoire • 224 Guinée • 227 Niger • 226 Burkina</p>
        </div>

        <div>
          <label className="text-xs font-bold">💬 Modèle du message automatique</label>
          <p className="mt-1 text-[11px] text-stone-500">Variables : {"{nom_client}"} {"{montant_restant}"} {"{montant_initial}"} {"{description}"} {"{date}"} {"{heure}"} {"{boutique}"} {"{tel_boutique}"}</p>
          <textarea rows={5} value={shop.messageTemplate || ""} onChange={(e) => setShop({ ...shop, messageTemplate: e.target.value })} className="mt-2 w-full rounded-2xl bg-stone-50 px-4 py-3 text-sm leading-relaxed ring-1 ring-stone-200" />
          <div className="mt-2 rounded-2xl bg-stone-900 p-4 text-sm leading-relaxed text-white">
            <p className="text-xs font-bold text-amber-300">👁️ APERÇU :</p>
            <p className="mt-1">« {exemple} »</p>
          </div>
        </div>

        {/* Fournisseur réel */}
        <div className="rounded-2xl bg-stone-950 p-4 text-white">
          <p className="font-black text-amber-300">🚀 Envoi RÉEL WhatsApp / SMS via Twilio</p>
          <p className="mt-1 text-xs text-stone-300">Créez un compte gratuit sur <b>twilio.com</b> → récupérez SID + Token + un numéro. Collez-les ici : ensuite chaque rappel part <b>vraiment</b>, même si vous dormez.</p>
          <div className="mt-3 grid gap-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShop({ ...shop, smsProvider: "manuel" })}
                className={`rounded-xl px-3 py-2.5 text-sm font-bold ${shop.smsProvider !== "twilio" ? "bg-amber-400 text-stone-900" : "bg-white/10"}`}
              >
                👆 Mode 1-clic (gratuit)
              </button>
              <button
                type="button"
                onClick={() => setShop({ ...shop, smsProvider: "twilio" })}
                className={`rounded-xl px-3 py-2.5 text-sm font-bold ${shop.smsProvider === "twilio" ? "bg-emerald-500 text-white" : "bg-white/10"}`}
              >
                🚀 Mode réel Twilio
              </button>
            </div>
            {shop.smsProvider === "twilio" && (
              <div className="grid gap-2 rounded-2xl bg-white/5 p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold text-stone-300">Account SID (AC…)</label>
                    <input value={shop.twilioAccountSid || ""} onChange={(e) => setShop({ ...shop, twilioAccountSid: e.target.value })} placeholder="ACxxxxxxxxxxxxxxxx" className="mt-1 w-full rounded-xl bg-white px-3 py-2 text-sm text-stone-900" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-stone-300">Auth Token</label>
                    <div className="flex gap-1">
                      <input type={showToken ? "text" : "password"} value={shop.twilioAuthToken || ""} onChange={(e) => setShop({ ...shop, twilioAuthToken: e.target.value })} placeholder="••••••••" className="mt-1 w-full rounded-xl bg-white px-3 py-2 text-sm text-stone-900" />
                      <button type="button" onClick={() => setShowToken(!showToken)} className="mt-1 rounded-xl bg-white/10 px-2 text-sm">{showToken ? "🙈" : "👁️"}</button>
                    </div>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold text-stone-300">📩 Numéro SMS Twilio (From)</label>
                    <input value={shop.twilioSmsFrom || ""} onChange={(e) => setShop({ ...shop, twilioSmsFrom: e.target.value })} placeholder="+1234567890" className="mt-1 w-full rounded-xl bg-white px-3 py-2 text-sm text-stone-900" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-stone-300">💚 Numéro WhatsApp Twilio</label>
                    <input value={shop.twilioWhatsappFrom || ""} onChange={(e) => setShop({ ...shop, twilioWhatsappFrom: e.target.value })} placeholder="whatsapp:+14155238886" className="mt-1 w-full rounded-xl bg-white px-3 py-2 text-sm text-stone-900" />
                  </div>
                </div>
                <p className="text-[11px] text-stone-400">💡 Sandbox WhatsApp gratuite : Twilio → Messaging → Try WhatsApp → suivez le code « join … » puis utilisez le numéro sandbox ici.</p>
              </div>
            )}
          </div>
        </div>

        <button className="w-full rounded-2xl bg-amber-400 px-4 py-3 font-black text-stone-900 hover:bg-amber-300">✅ Enregistrer les réglages</button>
      </form>

      {/* Test d'envoi */}
      <div className="rounded-3xl bg-white p-6 shadow ring-1 ring-stone-200">
        <h2 className="font-black">🧪 Tester l'envoi réel</h2>
        <p className="text-xs text-stone-500">Entrez VOTRE numéro : vous recevrez un vrai message de test.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => setTestCanal("whatsapp")} className={`rounded-xl px-4 py-2 text-sm font-bold ${testCanal === "whatsapp" ? "bg-[#25D366] text-white" : "bg-stone-100"}`}>💚 WhatsApp</button>
          <button onClick={() => setTestCanal("sms")} className={`rounded-xl px-4 py-2 text-sm font-bold ${testCanal === "sms" ? "bg-sky-600 text-white" : "bg-stone-100"}`}>📩 SMS</button>
        </div>
        <div className="mt-2 flex gap-2">
          <input value={testTel} onChange={(e) => setTestTel(e.target.value)} placeholder="Votre numéro ex: 77 123 45 67" className="flex-1 rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200" />
          <button onClick={tester} disabled={testBusy} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-black text-white disabled:opacity-50">
            {testBusy ? "⏳…" : "🚀 Tester"}
          </button>
        </div>
        {testResult && (
          <div className={`mt-3 rounded-xl p-3 text-sm ${testResult.ok ? "bg-emerald-600 text-white" : "bg-red-50 text-red-800 ring-1 ring-red-200"}`}>
            {testResult.ok ? `✅ Reçu ? Vérifiez votre téléphone (${testResult.to}) — SID ${testResult.sid}` : `⚠️ ${testResult.erreur || testResult.error || "Échec"}`}
          </div>
        )}
      </div>
    </div>
  );
}
