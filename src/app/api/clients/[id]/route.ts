import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { clients, dettes, paiements, rappels } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cid = Number(id);
    const rows = await db.select().from(clients).where(eq(clients.id, cid));
    if (!rows[0]) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    const ds = await db.select().from(dettes).where(eq(dettes.clientId, cid));
    const ps = ds.length
      ? await db.select().from(paiements)
      : [];
    const rs = await db.select().from(rappels).where(eq(rappels.clientId, cid));
    return NextResponse.json({ client: rows[0], dettes: ds, paiements: ps, rappels: rs });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const rows = await db
      .update(clients)
      .set({
        nom: body.nom,
        telephone: body.telephone,
        adresse: body.adresse,
        notes: body.notes,
      })
      .where(eq(clients.id, Number(id)))
      .returning();
    return NextResponse.json(rows[0]);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cid = Number(id);
    const ds = await db.select().from(dettes).where(eq(dettes.clientId, cid));
    const actives = ds.filter((d) => d.montantRestant > 0);
    if (actives.length > 0) {
      return NextResponse.json({ error: "Impossible : ce client a encore des dettes actives." }, { status: 400 });
    }
    await db.delete(clients).where(eq(clients.id, cid));
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
