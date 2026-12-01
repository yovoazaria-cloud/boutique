/**
 * Couche d'envoi réel WhatsApp / SMS.
 * - Fournisseur "twilio" : envoi HTTP réel vers l'API Twilio (SMS + WhatsApp).
 * - Sinon mode "manuel" : on génère les liens wa.me / sms: à ouvrir en 1 clic.
 */

export type Canal = "sms" | "whatsapp";

export interface TwilioConfig {
  accountSid: string;
  authToken: string;
  smsFrom: string;
  whatsappFrom: string;
}

export function getTwilioConfig(shop: any): TwilioConfig {
  return {
    accountSid:
      (shop?.twilioAccountSid || process.env.TWILIO_ACCOUNT_SID || "").trim(),
    authToken:
      (shop?.twilioAuthToken || process.env.TWILIO_AUTH_TOKEN || "").trim(),
    smsFrom: (shop?.twilioSmsFrom || process.env.TWILIO_SMS_FROM || "").trim(),
    whatsappFrom: (
      shop?.twilioWhatsappFrom ||
      process.env.TWILIO_WHATSAPP_FROM ||
      ""
    ).trim(),
  };
}

export function isTwilioConfigured(shop: any): { sms: boolean; whatsapp: boolean } {
  const c = getTwilioConfig(shop);
  const base = c.accountSid.startsWith("AC") && c.authToken.length >= 8;
  return {
    sms: base && c.smsFrom.length >= 4,
    whatsapp: base && c.whatsappFrom.length >= 4,
  };
}

export function getProviderStatus(shop: any): {
  provider: string;
  smsReady: boolean;
  whatsappReady: boolean;
  mode: "reel" | "manuel";
} {
  const provider = shop?.smsProvider || "manuel";
  if (provider === "twilio") {
    const { sms, whatsapp } = isTwilioConfigured(shop);
    return {
      provider,
      smsReady: sms,
      whatsappReady: whatsapp,
      mode: sms || whatsapp ? "reel" : "manuel",
    };
  }
  return { provider: "manuel", smsReady: false, whatsappReady: false, mode: "manuel" };
}

/** Normalise un numéro local (ex: "77 123 45 67") en format E.164 "+221771234567". */
export function normalizePhone(raw: string, indicatif = "221"): string {
  let p = (raw || "").replace(/[^0-9+]/g, "");
  if (!p) return "";
  if (p.startsWith("+")) return p;
  if (p.startsWith("00")) return "+" + p.slice(2);
  const code = (indicatif || "221").replace(/[^0-9]/g, "") || "221";
  if (p.startsWith(code)) return "+" + p;
  // Cas Sénégal & co : 9 chiffres commençant par 7/6/5
  if (p.length === 9) return `+${code}${p}`;
  if (p.length === 10 && p.startsWith("0")) return `+${code}${p.slice(1)}`;
  if (p.length > 9 && p.length <= 15) {
    // déjà avec indicatif sans +
    if (p.length > 10) return "+" + p;
    return `+${code}${p}`;
  }
  return "+" + p;
}

export function maskSecret(s: string): string {
  if (!s) return "—";
  if (s.length <= 6) return "••••••";
  return s.slice(0, 3) + "••••" + s.slice(-3);
}

/** Envoi réel via Twilio. Retourne { ok, sid?, error? }. */
export async function sendViaTwilio(opts: {
  to: string; // E.164
  body: string;
  canal: Canal;
  config: TwilioConfig;
}): Promise<{ ok: boolean; sid?: string; error?: string }> {
  const { to, body, canal, config } = opts;
  try {
    if (!config.accountSid || !config.authToken) {
      return { ok: false, error: "Twilio non configuré (SID / Token manquants)." };
    }
    let from = canal === "whatsapp" ? config.whatsappFrom : config.smsFrom;
    if (!from) return { ok: false, error: `Numéro d'envoi ${canal} non configuré.` };
    let dest = to;
    // Twilio WhatsApp exige le préfixe whatsapp:
    if (canal === "whatsapp") {
      if (!from.startsWith("whatsapp:")) from = `whatsapp:${from}`;
      if (!dest.startsWith("whatsapp:")) dest = `whatsapp:${dest}`;
    }
    const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`;
    const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString("base64");
    const params = new URLSearchParams({ From: from, To: dest, Body: body });
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data as any)?.message || `Erreur Twilio ${res.status}`;
      return { ok: false, error: msg };
    }
    return { ok: true, sid: (data as any)?.sid };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Erreur réseau Twilio" };
  }
}
