import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { shopSettings } from "@/db/schema";
import {
  normalizePhone,
  getTwilioConfig,
  sendViaTwilio,
  getProviderStatus,
  type Canal,
} from "@/lib/messaging";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const canal = (body.canal === "sms" ? "sms" : "whatsapp") as Canal;
    const telephone = body.telephone || "";
    if (!telephone) return NextResponse.json({ error: "Numéro de test requis." }, { status: 400 });

    const rows = await db.select().from(shopSettings).limit(1);
    const shop = rows[0];
    if (!shop) return NextResponse.json({ error: "Paramètres introuvables." }, { status: 400 });

    const status = getProviderStatus(shop);
    if (shop.smsProvider !== "twilio") {
      return NextResponse.json({
        ok: false,
        mode: "manuel",
        erreur: "Passez le fournisseur sur « Twilio » et renseignez vos clés pour l'envoi réel.",
        statutProvider: status,
      });
    }
    const config = getTwilioConfig(shop);
    const to = normalizePhone(telephone, shop.indicatifPays || "221");
    const msg =
      body.message ||
      `Test ${canal === "whatsapp" ? "WhatsApp" : "SMS"} depuis ${shop.nomBoutique || "votre boutique"} ✅ Si vous recevez ceci, l'envoi réel fonctionne !`;

    const r = await sendViaTwilio({ to, body: msg, canal, config });
    return NextResponse.json({
      ok: r.ok,
      to,
      sid: r.sid || null,
      erreur: r.error || null,
      statutProvider: status,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
