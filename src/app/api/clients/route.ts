import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { clients, dettes } from "@/db/schema";
import { desc, like, or, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    let rows = await db.select().from(clients).orderBy(desc(clients.createdAt));
    if (q) {
      const needle = q.toLowerCase();
      rows = rows.filter(
        (c) =>
          c.nom.toLowerCase().includes(needle) ||
          c.telephone.includes(needle)
      );
    }
    const allDettes = await db.select().from(dettes);
    const enriched = rows.map((c) => {
      const ds = allDettes.filter((d) => d.clientId === c.id && d.montantRestant > 0);
      return {
        ...c,
        totalDette: ds.reduce((s, d) => s + d.montantRestant, 0),
        nbDettes: ds.length,
        enRetard: ds.some((d) => d.datePromesse < new Date().toISOString().slice(0, 10)),
      };
    });
    return NextResponse.json(enriched);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.nom || !body.telephone) {
      return NextResponse.json({ error: "Nom et téléphone requis" }, { status: 400 });
    }
    const rows = await db
      .insert(clients)
      .values({
        nom: body.nom.trim(),
        telephone: body.telephone.trim(),
        adresse: body.adresse || "",
        notes: body.notes || "",
      })
      .returning();
    return NextResponse.json(rows[0], { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
