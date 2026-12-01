import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { dettes, paiements } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const rows = await db.select().from(dettes).where(eq(dettes.id, Number(id)));
    if (!rows[0]) return NextResponse.json({ error: "Dette introuvable" }, { status: 404 });
    const ps = await db.select().from(paiements).where(eq(paiements.detteId, Number(id)));
    return NextResponse.json({ dette: rows[0], paiements: ps });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const rows0 = await db.select().from(dettes).where(eq(dettes.id, Number(id)));
    if (!rows0[0]) return NextResponse.json({ error: "Dette introuvable" }, { status: 404 });
    const rows = await db
      .update(dettes)
      .set({
        description: body.description ?? rows0[0].description,
        datePromesse: body.datePromesse ?? rows0[0].datePromesse,
        heurePromesse: body.heurePromesse ?? rows0[0].heurePromesse,
        priorite: body.priorite ?? rows0[0].priorite,
        statut: body.statut ?? rows0[0].statut,
      })
      .where(eq(dettes.id, Number(id)))
      .returning();
    return NextResponse.json(rows[0]);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.delete(paiements).where(eq(paiements.detteId, Number(id)));
    await db.delete(dettes).where(eq(dettes.id, Number(id)));
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
