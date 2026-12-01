import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  date,
  boolean,
} from "drizzle-orm/pg-core";

export const shopSettings = pgTable("shop_settings", {
  id: serial("id").primaryKey(),
  nomBoutique: text("nom_boutique").default("Ma Boutique").notNull(),
  proprietaire: text("proprietaire").default("Boutiquier"),
  telephone: text("telephone").default(""),
  adresse: text("adresse").default(""),
  messageTemplate: text("message_template").default(
    "Bonjour {nom_client}, c'est {boutique}. Rappel : vous devez encore {montant_restant} (dette : {description}). Vous aviez promis de payer le {date} à {heure}. Merci de passer régler aujourd'hui. — {boutique} ({tel_boutique})"
  ),
  rappelAvantJours: integer("rappel_avant_jours").default(2).notNull(),
  heureEnvoi: text("heure_envoi").default("08:00"),
  autoEnabled: boolean("auto_enabled").default(true).notNull(),
  // — Envoi réel WhatsApp / SMS —
  smsProvider: text("sms_provider").default("manuel").notNull(),
  indicatifPays: text("indicatif_pays").default("221").notNull(),
  twilioAccountSid: text("twilio_account_sid").default(""),
  twilioAuthToken: text("twilio_auth_token").default(""),
  twilioSmsFrom: text("twilio_sms_from").default(""),
  twilioWhatsappFrom: text("twilio_whatsapp_from").default(""),
});

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  telephone: text("telephone").notNull(),
  adresse: text("adresse").default(""),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const dettes = pgTable("dettes", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  montantInitial: integer("montant_initial").notNull(),
  montantRestant: integer("montant_restant").notNull(),
  description: text("description").default(""),
  dateDette: date("date_dette").defaultNow().notNull(),
  datePromesse: date("date_promesse").notNull(),
  heurePromesse: text("heure_promesse").notNull(),
  statut: text("statut").default("en_cours").notNull(),
  priorite: text("priorite").default("normale").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const paiements = pgTable("paiements", {
  id: serial("id").primaryKey(),
  detteId: integer("dette_id").notNull(),
  montant: integer("montant").notNull(),
  datePaiement: timestamp("date_paiement").defaultNow().notNull(),
  mode: text("mode").default("especes").notNull(),
  note: text("note").default(""),
});

export const rappels = pgTable("rappels", {
  id: serial("id").primaryKey(),
  detteId: integer("dette_id").notNull(),
  clientId: integer("client_id").notNull(),
  canal: text("canal").default("auto").notNull(),
  type: text("type").default("jour-j").notNull(),
  message: text("message").notNull(),
  statut: text("statut").default("envoye").notNull(),
  destinataire: text("destinataire").default(""),
  sidExterne: text("sid_externe").default(""),
  erreur: text("erreur").default(""),
  dateProgrammee: timestamp("date_programmee").defaultNow(),
  dateEnvoyee: timestamp("date_envoyee").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ShopSettings = typeof shopSettings.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type Dette = typeof dettes.$inferSelect;
export type Paiement = typeof paiements.$inferSelect;
export type Rappel = typeof rappels.$inferSelect;
