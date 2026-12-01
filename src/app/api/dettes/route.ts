import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { dettes, clients } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const statut = searchParams.get("statut") || "toutes"; // toutes | actives | soldees | retard | aujourdhui
    const q = (searchParams.get("q") || "").toLowerCase();

    let all = await db.select().from(dettes).orderBy(desc(dettes.createdAt));
    const allClients = await db.select().from(clients);
    const cmap = new Map(allClients.map((c) => [c.id, c]));
    const today = new Date().toISOString().slice(0, 10);

    if (statut === "actives") all = all.filter((d) => d.montantRestant > 0);
    if (statut === "soldees") all = all.filter((d) => d.montantRestant <= 0);
    if (statut === "retard") all = all.filter((d) => d.montantRestant > 0 && d.datePromesse < today);
    if (statut === "aujourdhui") all = all.filter((d) => d.montantRestant > 0 && d.datePromesse === today);

    let joined = all.map((d) => ({ ...d, client: cmap.get(d.clientId) || null }));
    if (q) {
      joined = joined.filter(
        (d) =>
          (d.client?.nom || "").toLowerCase().includes(q) ||
          (d.client?.telephone || "").includes(q) ||
          (d.description || "").toLowerCase().includes(q)
      );
    }
    return NextResponse.json(joined);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const montant = Number(body.montantInitial);
    if (!body.clientId || !montant || montant <= 0) {
      return NextResponse.json({ error: "Client et montant valides requis" }, { status: 400 });
    }
    if (!body.datePromesse || !body.heurePromesse) {
      return NextResponse.json({ error: "Date et heure de promesse requises" }, { status: 400 });
    }
    const rows = await db
      .insert(dettes)
      .values({
        clientId: Number(body.clientId),
        montantInitial: montant,
        montantRestant: montant,
        description: body.description || "",
        dateDette: body.dateDette || new Date().toISOString().slice(0, 10),
        datePromesse: body.datePromesse,
        heurePromesse: body.heurePromesse,
        statut: "en_cours",
        priorite: body.priorite || "normale",
      })
      .returning();
    return NextResponse.json(rows[0], { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
