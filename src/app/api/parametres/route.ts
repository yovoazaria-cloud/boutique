import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { shopSettings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function getOrCreate() {
  const rows = await db.select().from(shopSettings).limit(1);
  if (rows.length > 0) return rows[0];
  const inserted = await db.insert(shopSettings).values({}).returning();
  return inserted[0];
}

export async function GET() {
  try {
    const s = await getOrCreate();
    return NextResponse.json(s);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const current = await getOrCreate();
    const rows = await db
      .update(shopSettings)
      .set({
        nomBoutique: body.nomBoutique ?? current.nomBoutique,
        proprietaire: body.proprietaire ?? current.proprietaire,
        telephone: body.telephone ?? current.telephone,
        adresse: body.adresse ?? current.adresse,
        messageTemplate: body.messageTemplate ?? current.messageTemplate,
        rappelAvantJours:
          body.rappelAvantJours !== undefined ? Number(body.rappelAvantJours) : current.rappelAvantJours,
        heureEnvoi: body.heureEnvoi ?? current.heureEnvoi,
        autoEnabled: body.autoEnabled !== undefined ? Boolean(body.autoEnabled) : current.autoEnabled,
        smsProvider: body.smsProvider ?? (current as any).smsProvider ?? "manuel",
        indicatifPays: body.indicatifPays ?? (current as any).indicatifPays ?? "221",
        twilioAccountSid: body.twilioAccountSid ?? (current as any).twilioAccountSid ?? "",
        twilioAuthToken: body.twilioAuthToken ?? (current as any).twilioAuthToken ?? "",
        twilioSmsFrom: body.twilioSmsFrom ?? (current as any).twilioSmsFrom ?? "",
        twilioWhatsappFrom: body.twilioWhatsappFrom ?? (current as any).twilioWhatsappFrom ?? "",
      })
      .where(eq(shopSettings.id, current.id))
      .returning();
    return NextResponse.json(rows[0]);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
