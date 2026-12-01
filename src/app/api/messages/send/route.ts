import { NextResponse, NextRequest } from "next/server";
import { db } from "@/db";
import { rappels, dettes, clients, shopSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { buildMessage, formatMontant, formatDateShort, waLink, smsLink } from "@/lib/utils";
import {
  normalizePhone,
  getTwilioConfig,
  sendViaTwilio,
  getProviderStatus,
  type Canal,
} from "@/lib/messaging";

export const dynamic = "force-dynamic";

function renderMessage(template: string, client: any, dette: any, shop: any) {
  return buildMessage(template, {
    nom_client: client?.nom || "cher client",
    montant_initial: formatMontant(dette?.montantInitial || 0),
    montant_restant: formatMontant(dette?.montantRestant || 0),
    description: dette?.description || "achat à crédit",
    date: dette ? formatDateShort(dette.datePromesse) : "",
    heure: dette?.heurePromesse || "",
    boutique: shop?.nomBoutique || "la boutique",
    tel_boutique: shop?.telephone || "",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const canal = (body.canal === "sms" ? "sms" : "whatsapp") as Canal;
    const detteId = body.detteId ? Number(body.detteId) : null;

    const srows = await db.select().from(shopSettings).limit(1);
    let shop = srows[0];
    if (!shop) {
      const ins = await db.insert(shopSettings).values({}).returning();
      shop = ins[0];
    }

    let client: any = null;
    let dette: any = null;
    let phoneRaw = body.telephone || "";

    if (detteId) {
      const drows = await db.select().from(dettes).where(eq(dettes.id, detteId));
      if (!drows[0]) return NextResponse.json({ error: "Dette introuvable" }, { status: 400 });
      dette = drows[0];
      const crows = await db.select().from(clients).where(eq(clients.id, dette.clientId));
      client = crows[0];
      phoneRaw = client?.telephone || "";
    } else if (body.clientId) {
      const crows = await db.select().from(clients).where(eq(clients.id, Number(body.clientId)));
      client = crows[0];
      phoneRaw = client?.telephone || phoneRaw;
    }

    if (!phoneRaw) return NextResponse.json({ error: "Numéro de téléphone introuvable." }, { status: 400 });

    const indicatif = shop?.indicatifPays || "221";
    const to = normalizePhone(phoneRaw, indicatif);

    const template =
      body.message ||
      shop?.messageTemplate ||
      "Bonjour {nom_client}, c'est {boutique}. Rappel : vous devez encore {montant_restant} ({description}). Promesse : le {date} à {heure}. Merci de passer régler. — {boutique}";
    // Si message fourni et messagePerso=true, on l'utilise tel quel, sinon on rend le template
    const message: string =
      body.message && dette
        ? body.message
        : dette
          ? renderMessage(template, client, dette, shop)
          : body.message || "Bonjour, petit rappel de votre boutique.";

    const status = getProviderStatus(shop);
    const config = getTwilioConfig(shop);
    const canSendReal =
      shop?.smsProvider === "twilio" &&
      (canal === "sms" ? status.smsReady : status.whatsappReady);

    let envoi: { ok: boolean; sid?: string; error?: string; mode: string } = {
      ok: false,
      mode: "manuel",
    };

    if (canSendReal && !body.forceManuel) {
      const r = await sendViaTwilio({ to, body: message, canal, config });
      envoi = { ...r, mode: r.ok ? "reel-twilio" : "manuel" };
    } else {
      envoi = {
        ok: false,
        mode: "manuel",
        error:
          shop?.smsProvider === "twilio"
            ? `Twilio ${canal} non configuré — utilisez l'envoi en 1 clic ci-dessous puis validez.`
            : "Mode manuel : ouvrez WhatsApp/SMS en 1 clic.",
      };
    }

    // On journalise dans le cahier (rappels)
    let log: any = null;
    if (dette && client) {
      const today = new Date().toISOString().slice(0, 10);
      let type = "manuel";
      if (dette.datePromesse === today) type = "jour-j";
      else if (dette.datePromesse < today) type = "retard";
      else type = "avant";
      const rows = await db
        .insert(rappels)
        .values({
          detteId: dette.id,
          clientId: client.id,
          canal,
          type: body.type || type,
          message,
          statut: envoi.ok ? "envoye" : "manuel-a-confirmer",
          destinataire: to,
          sidExterne: envoi.sid || "",
          erreur: envoi.ok ? "" : envoi.error || "",
        })
        .returning();
      log = rows[0];
    }

    return NextResponse.json({
      ok: envoi.ok,
      mode: envoi.mode,
      to,
      message,
      sid: envoi.sid || null,
      erreur: envoi.error || null,
      statutProvider: status,
      // Liens 1-clic de secours (toujours fournis)
      waUrl: waLink(phoneRaw, message),
      smsUrl: smsLink(phoneRaw, message),
      log,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
