import { NextResponse } from "next/server";
import { db } from "@/db";
import { rappels, dettes, clients, shopSettings } from "@/db/schema";
import { buildMessage, formatMontant, formatDateShort } from "@/lib/utils";
import {
  normalizePhone,
  getTwilioConfig,
  sendViaTwilio,
  getProviderStatus,
} from "@/lib/messaging";

export const dynamic = "force-dynamic";

/**
 * Moteur automatique : le système lui-même envoie les messages.
 * - Si Twilio est configuré (SMS/WhatsApp), l'envoi est RÉEL vers le téléphone.
 * - Sinon, le message est préparé + journalisé, à envoyer en 1 clic (wa.me / sms:).
 */
export async function POST() {
  try {
    const srows = await db.select().from(shopSettings).limit(1);
    let shop = srows[0];
    if (!shop) {
      const ins = await db.insert(shopSettings).values({}).returning();
      shop = ins[0];
    }
    if (!shop.autoEnabled) {
      return NextResponse.json({ ok: true, envoyes: 0, raison: "auto désactivé" });
    }

    const avantJours = shop.rappelAvantJours ?? 2;
    const today = new Date().toISOString().slice(0, 10);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const status = getProviderStatus(shop);
    const twilio = getTwilioConfig(shop);
    // Canal auto : WhatsApp en priorité si dispo, sinon SMS, sinon journal seul
    const canalAuto =
      (shop as any).smsProvider === "twilio" && status.whatsappReady
        ? "whatsapp"
        : (shop as any).smsProvider === "twilio" && status.smsReady
          ? "sms"
          : "auto";

    const allDettes = await db.select().from(dettes);
    const actives = allDettes.filter((d) => d.montantRestant > 0);
    const allClients = await db.select().from(clients);
    const cmap = new Map(allClients.map((c) => [c.id, c]));
    const allRappels = await db.select().from(rappels);

    const dejaEnvoyeAujourdhui = (detteId: number, type: string) =>
      allRappels.some((r) => {
        if (r.detteId !== detteId || r.type !== type) return false;
        if (r.canal !== "auto" && r.canal !== "sms" && r.canal !== "whatsapp") return false;
        const d = new Date(r.dateEnvoyee);
        return d >= todayStart;
      });

    const template =
      shop.messageTemplate ||
      "Bonjour {nom_client}, c'est {boutique}. Rappel : vous devez encore {montant_restant} ({description}). Promesse : le {date} à {heure}. Merci de passer régler. — {boutique}";

    let envoyes: any[] = [];

    for (const dette of actives) {
      const client = cmap.get(dette.clientId);
      if (!client) continue;

      let type: string | null = null;
      let prefix = "";
      if (dette.datePromesse < today) {
        type = "retard";
        const jours = Math.round(
          (new Date(today + "T12:00:00").getTime() - new Date(dette.datePromesse + "T12:00:00").getTime()) / 86400000
        );
        prefix = `⚠️ RETARD de ${jours} jour(s). `;
      } else if (dette.datePromesse === today) {
        type = "jour-j";
        prefix = `🔔 C'est aujourd'hui à ${dette.heurePromesse} ! `;
      } else {
        const diff = Math.round(
          (new Date(dette.datePromesse + "T12:00:00").getTime() - new Date(today + "T12:00:00").getTime()) / 86400000
        );
        if (diff <= avantJours) {
          type = "avant";
          prefix = `⏳ Rappel : échéance dans ${diff} jour(s). `;
        }
      }
      if (!type) continue;
      if (dejaEnvoyeAujourdhui(dette.id, type)) continue;

      const corps = buildMessage(template, {
        nom_client: client.nom,
        montant_initial: formatMontant(dette.montantInitial),
        montant_restant: formatMontant(dette.montantRestant),
        description: dette.description || "achat à crédit",
        date: formatDateShort(dette.datePromesse),
        heure: dette.heurePromesse,
        boutique: shop.nomBoutique || "la boutique",
        tel_boutique: shop.telephone || "",
      });
      const message = prefix + corps;

      let statut = "envoye";
      let sidExterne = "";
      let erreur = "";
      let destinataire = "";
      let canalFinal = canalAuto;

      if (canalAuto === "sms" || canalAuto === "whatsapp") {
        destinataire = normalizePhone(client.telephone, (shop as any).indicatifPays || "221");
        const r = await sendViaTwilio({
          to: destinataire,
          body: message,
          canal: canalAuto as "sms" | "whatsapp",
          config: twilio,
        });
        if (r.ok) {
          statut = "envoye";
          sidExterne = r.sid || "";
        } else {
          statut = "echec";
          erreur = r.error || "";
          canalFinal = "auto";
        }
      } else {
        destinataire = normalizePhone(client.telephone, (shop as any).indicatifPays || "221");
      }

      const rows = await db
        .insert(rappels)
        .values({
          detteId: dette.id,
          clientId: dette.clientId,
          canal: canalFinal,
          type,
          message,
          statut,
          destinataire,
          sidExterne,
          erreur,
        })
        .returning();
      envoyes.push({
        ...rows[0],
        clientNom: client.nom,
        clientTel: client.telephone,
        envoiReel: statut === "envoye" && (canalFinal === "sms" || canalFinal === "whatsapp"),
      });
    }

    return NextResponse.json({
      ok: true,
      envoyes: envoyes.length,
      canalAuto,
      modeReel: canalAuto === "sms" || canalAuto === "whatsapp",
      details: envoyes,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function GET() {
  return POST();
}
