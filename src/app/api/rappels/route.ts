import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { rappels, dettes, clients, shopSettings } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { buildMessage, formatMontant, formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(rappels).orderBy(desc(rappels.dateEnvoyee)).limit(200);
    const allClients = await db.select().from(clients);
    const allDettes = await db.select().from(dettes);
    const cmap = new Map(allClients.map((c) => [c.id, c]));
    const dmap = new Map(allDettes.map((d) => [d.id, d]));
    return NextResponse.json(
      rows.map((r) => ({ ...r, client: cmap.get(r.clientId) || null, dette: dmap.get(r.detteId) || null }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

function renderMessage(template: string, client: any, dette: any, shop: any) {
  return buildMessage(template, {
    nom_client: client?.nom || "cher client",
    montant_initial: formatMontant(dette.montantInitial),
    montant_restant: formatMontant(dette.montantRestant),
    description: dette.description || "achat à crédit",
    date: formatDateShort(dette.datePromesse),
    heure: dette.heurePromesse,
    boutique: shop?.nomBoutique || "la boutique",
    tel_boutique: shop?.telephone || "",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const detteId = Number(body.detteId);
    const canal = body.canal || "manuel";
    if (!detteId) return NextResponse.json({ error: "detteId requis" }, { status: 400 });

    const drows = await db.select().from(dettes).where(eq(dettes.id, detteId));
    if (!drows[0]) return NextResponse.json({ error: "Dette introuvable" }, { status: 404 });
    const dette = drows[0];
    const crows = await db.select().from(clients).where(eq(clients.id, dette.clientId));
    const srows = await db.select().from(shopSettings).limit(1);
    const shop = srows[0];

    const template = body.message || shop?.messageTemplate || "Bonjour {nom_client}, rappel : {montant_restant} à payer le {date} à {heure}. — {boutique}";
    const message = body.message && body.messageRaw !== true
      ? body.message
      : renderMessage(template, crows[0], dette, shop);

    const today = new Date().toISOString().slice(0, 10);
    let type = "manuel";
    if (dette.datePromesse === today) type = "jour-j";
    else if (dette.datePromesse < today) type = "retard";
    else type = "avant";

    const rows = await db
      .insert(rappels)
      .values({
        detteId,
        clientId: dette.clientId,
        canal,
        type: body.type || type,
        message,
        statut: "envoye",
      })
      .returning();
    return NextResponse.json(rows[0], { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
