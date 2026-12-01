import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { dettes, paiements } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(paiements).orderBy(desc(paiements.datePaiement)).limit(100);
    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const montant = Number(body.montant);
    const detteId = Number(body.detteId);
    if (!detteId || !montant || montant <= 0) {
      return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
    }
    const drows = await db.select().from(dettes).where(eq(dettes.id, detteId));
    if (!drows[0]) return NextResponse.json({ error: "Dette introuvable" }, { status: 404 });
    const dette = drows[0];
    if (montant > dette.montantRestant) {
      return NextResponse.json({ error: `Le montant dépasse le reste (${dette.montantRestant} F)` }, { status: 400 });
    }
    const newRestant = dette.montantRestant - montant;
    await db.insert(paiements).values({
      detteId,
      montant,
      mode: body.mode || "especes",
      note: body.note || "",
    });
    await db
      .update(dettes)
      .set({
        montantRestant: newRestant,
        statut: newRestant <= 0 ? "solde" : montant < dette.montantRestant && dette.montantRestant !== dette.montantInitial || dette.montantRestant - montant < dette.montantInitial ? (newRestant < dette.montantInitial ? "partiel" : "en_cours") : "en_cours",
      })
      .where(eq(dettes.id, detteId));
    const updated = await db.select().from(dettes).where(eq(dettes.id, detteId));
    return NextResponse.json(updated[0], { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
