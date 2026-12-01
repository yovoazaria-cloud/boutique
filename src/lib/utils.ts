export function formatMontant(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n) + " F";
}

export function formatDateFR(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr + (dateStr.length === 10 ? "T12:00:00" : ""));
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function todayISO(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export function joursRestants(datePromesse: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cible = new Date(datePromesse + "T12:00:00");
  cible.setHours(0, 0, 0, 0);
  const diff = cible.getTime() - today.getTime();
  return Math.round(diff / 86400000);
}

export function statutEcheance(datePromesse: string, montantRestant: number): {
  label: string;
  tone: "retard" | "jourj" | "bientot" | "avenir" | "solde";
} {
  if (montantRestant <= 0) return { label: "Soldée", tone: "solde" };
  const j = joursRestants(datePromesse);
  if (j < 0) return { label: `En retard de ${Math.abs(j)} j`, tone: "retard" };
  if (j === 0) return { label: "À payer aujourd'hui", tone: "jourj" };
  if (j === 1) return { label: "À payer demain", tone: "bientot" };
  if (j <= 3) return { label: `Dans ${j} jours`, tone: "bientot" };
  return { label: `Dans ${j} jours`, tone: "avenir" };
}

export function buildMessage(
  template: string,
  vars: Record<string, string>
): string {
  let msg = template;
  for (const [k, v] of Object.entries(vars)) {
    msg = msg.split(`{${k}}`).join(v);
  }
  return msg;
}

export function defaultTemplateVars(d: {
  nom_client: string;
  montant_initial: string;
  montant_restant: string;
  description: string;
  date: string;
  heure: string;
  boutique: string;
  tel_boutique: string;
}) {
  return d;
}

export function waLink(phone: string, message: string): string {
  let p = (phone || "").replace(/[^0-9]/g, "");
  // Si numéro local 8-9 chiffres sans indicatif, on le garde tel quel (WhatsApp gère si compte local) — on ne force pas d'indicatif
  const text = encodeURIComponent(message);
  if (!p) return `https://wa.me/?text=${text}`;
  return `https://wa.me/${p}?text=${text}`;
}

export function smsLink(phone: string, message: string): string {
  return `sms:${phone}?body=${encodeURIComponent(message)}`;
}

export function combineDateHeure(dateStr: string, heureStr: string): Date {
  // heureStr "14:30"
  const [h, m] = (heureStr || "08:00").split(":").map(Number);
  const d = new Date(dateStr + "T12:00:00");
  d.setHours(h || 8, m || 0, 0, 0);
  return d;
}

export function estHeureDepassee(datePromesse: string, heurePromesse: string): boolean {
  const cible = combineDateHeure(datePromesse, heurePromesse);
  return new Date() > cible;
}
