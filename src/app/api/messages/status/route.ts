import { NextResponse } from "next/server";
import { db } from "@/db";
import { shopSettings } from "@/db/schema";
import { getProviderStatus, maskSecret } from "@/lib/messaging";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(shopSettings).limit(1);
    let shop = rows[0];
    if (!shop) {
      const ins = await db.insert(shopSettings).values({}).returning();
      shop = ins[0];
    }
    const status = getProviderStatus(shop);
    return NextResponse.json({
      provider: shop.smsProvider || "manuel",
      indicatifPays: shop.indicatifPays || "221",
      smsReady: status.smsReady,
      whatsappReady: status.whatsappReady,
      mode: status.mode,
      twilioSmsFrom: shop.twilioSmsFrom || process.env.TWILIO_SMS_FROM || "",
      twilioWhatsappFrom: shop.twilioWhatsappFrom || process.env.TWILIO_WHATSAPP_FROM || "",
      hasSid: Boolean(shop.twilioAccountSid || process.env.TWILIO_ACCOUNT_SID),
      sidPreview: maskSecret(shop.twilioAccountSid || process.env.TWILIO_ACCOUNT_SID || ""),
      hasToken: Boolean(shop.twilioAuthToken || process.env.TWILIO_AUTH_TOKEN),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
