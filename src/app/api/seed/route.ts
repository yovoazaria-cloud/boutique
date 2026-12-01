import { NextResponse } from "next/server";
import { db } from "@/db";
import { clients, dettes } from "@/db/schema";

export const dynamic = "force-dynamic";

function iso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export async function POST() {
  // 🔒 Guard : seed uniquement en développement
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not available" }, { status: 404 });
  }

  try {
    const existing = await db.select().from(clients).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ ok: false, raison: "déjà des données" });
    }
    const c1 = await db.insert(clients).values({ nom: "Awa Diallo", telephone: "771234567", adresse: "Pikine", notes: "Cliente fidèle" }).returning();
    const c2 = await db.insert(clients).values({ nom: "Moussa Ndiaye", telephone: "761112233", adresse: "Guédiawaye", notes: "" }).returning();
    const c3 = await db.insert(clients).values({ nom: "Fatou Sow", telephone: "779998877", adresse: "Thiaroye", notes: "Paye toujours à l'heure" }).returning();
    const c4 = await db.insert(clients).values({ nom: "Ibrahima Fall", telephone: "775556666", adresse: "Mbao", notes: "" }).returning();

    await db.insert(dettes).values([
      { clientId: c1[0].id, montantInitial: 15000, montantRestant: 15000, description: "Riz 25kg + huile 5L", dateDette: iso(-6), datePromesse: iso(-2), heurePromesse: "18:00", statut: "en_cours", priorite: "haute" },
      { clientId: c2[0].id, montantInitial: 8500, montantRestant: 8500, description: "Savon, sucre, lait", dateDette: iso(-2), datePromesse: iso(0), heurePromesse: "20:00", statut: "en_cours", priorite: "normale" },
      { clientId: c3[0].id, montantInitial: 25000, montantRestant: 10000, description: "Pâtes, conserves, jus", dateDette: iso(-4), datePromesse: iso(1), heurePromesse: "12:00", statut: "partiel", priorite: "normale" },
      { clientId: c4[0].id, montantInitial: 5000, montantRestant: 5000, description: "Pain + œufs", dateDette: iso(-1), datePromesse: iso(3), heurePromesse: "09:30", statut: "en_cours", priorite: "basse" },
    ]);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[seed]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
