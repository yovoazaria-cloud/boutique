import { NextResponse } from "next/server";
import { db } from "@/db";
import { clients, dettes, paiements, rappels } from "@/db/schema";
import { sql, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const allDettes = await db.select().from(dettes);
    const allClients = await db.select().from(clients);
    const allPaiements = await db.select({ montant: paiements.montant, datePaiement: paiements.datePaiement }).from(paiements);
    const allRappels = await db.select().from(rappels);

    const today = new Date().toISOString().slice(0, 10);
    const actives = allDettes.filter((d) => d.montantRestant > 0);
    const totalEnDette = actives.reduce((s, d) => s + d.montantRestant, 0);
    const totalPrete = allDettes.reduce((s, d) => s + d.montantInitial, 0);
    const totalRecupere = totalPrete - totalEnDette;

    const enRetard = actives.filter((d) => d.datePromesse < today);
    const montantRetard = enRetard.reduce((s, d) => s + d.montantRestant, 0);
    const aujourdhui = actives.filter((d) => d.datePromesse === today);
    const montantAujourdhui = aujourdhui.reduce((s, d) => s + d.montantRestant, 0);

    const debutMois = new Date();
    debutMois.setDate(1);
    debutMois.setHours(0, 0, 0, 0);
    const recupereMois = allPaiements
      .filter((p) => new Date(p.datePaiement) >= debutMois)
      .reduce((s, p) => s + p.montant, 0);

    // 7 prochains jours
    const prochains: { date: string; count: number; montant: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const list = actives.filter((x) => x.datePromesse === iso);
      prochains.push({
        date: iso,
        count: list.length,
        montant: list.reduce((s, x) => s + x.montantRestant, 0),
      });
    }

    // Top débiteurs
    const parClient = new Map<number, { montant: number; nb: number }>();
    for (const d of actives) {
      const e = parClient.get(d.clientId) || { montant: 0, nb: 0 };
      e.montant += d.montantRestant;
      e.nb += 1;
      parClient.set(d.clientId, e);
    }
    const topDebiteurs = [...parClient.entries()]
      .sort((a, b) => b[1].montant - a[1].montant)
      .slice(0, 5)
      .map(([clientId, v]) => {
        const c = allClients.find((x) => x.id === clientId);
        return { clientId, nom: c?.nom || "Client", telephone: c?.telephone || "", ...v };
      });

    return NextResponse.json({
      totalEnDette,
      totalPrete,
      totalRecupere,
      recupereMois,
      nbClients: allClients.length,
      nbClientsEnDette: parClient.size,
      nbDettesActives: actives.length,
      nbDettesSoldees: allDettes.length - actives.length,
      nbEnRetard: enRetard.length,
      montantRetard,
      nbAujourdhui: aujourdhui.length,
      montantAujourdhui,
      nbRappels: allRappels.length,
      prochains,
      topDebiteurs,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
