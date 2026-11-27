import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formatage strict en Francs CFA sans décimales avec séparateur de milliers
 * Ex: 15000 -> "15 000 FCFA"
 */
export function formatFCFA(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return "0 FCFA";
  }
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${formatted} FCFA`;
}

/**
 * Formatage d'une date en français (Afrique de l'Ouest / Abidjan)
 */
export function formatDateCI(date: Date | string | null | undefined, includeTime = true): string {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "-";

  const options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(includeTime && { hour: "2-digit", minute: "2-digit" }),
    timeZone: "Africa/Abidjan",
  };

  try {
    return new Intl.DateTimeFormat("fr-CI", options).format(d);
  } catch {
    return new Intl.DateTimeFormat("fr-FR", options).format(d);
  }
}

/**
 * Nettoyage et formatage du numéro de téléphone ivoirien pour WhatsApp (+225)
 */
export function cleanPhoneForWhatsApp(phone: string): string {
  const digitsOnly = phone.replace(/\D/g, "");
  if (digitsOnly.startsWith("225")) {
    return digitsOnly;
  }
  if (digitsOnly.length === 10) {
    return `225${digitsOnly}`;
  }
  return digitsOnly;
}

/**
 * Génération du lien direct WhatsApp wa.me/+225...
 */
export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = cleanPhoneForWhatsApp(phone);
  const encodedMsg = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedMsg}`;
}

export const ORDER_STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; border: string; step: number }
> = {
  DEPOSE: {
    label: "Reçu au comptoir",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    step: 1,
  },
  EN_LAVAGE: {
    label: "Lavage / Nettoyage",
    color: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    step: 2,
  },
  EN_REPASSAGE: {
    label: "Séchage / Repassage",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    step: 3,
  },
  PRET: {
    label: "Prêt pour retrait",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    step: 4,
  },
  LIVRE: {
    label: "Retiré & Soldé",
    color: "text-gray-700",
    bg: "bg-gray-100",
    border: "border-gray-200",
    step: 5,
  },
  ANNULE: {
    label: "Annulé",
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
    step: 0,
  },
};

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  LAVAGE_REPASSAGE: "Lavage + Repassage",
  NETTOYAGE_SEC: "Nettoyage à sec",
  REPASSAGE_SEUL: "Repassage seul",
  LAVAGE_SIMPLE: "Lavage simple",
  BLANCHISSERIE_KILO: "Blanchisserie au kilo",
};

export const PAYMENT_METHODS: Record<string, { label: string; icon: string; color: string }> = {
  ESPECES: { label: "Espèces (Cash)", icon: "Banknote", color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  WAVE: { label: "Wave CI (0%)", icon: "Waves", color: "text-sky-600 bg-sky-50 border-sky-200" },
  ORANGE_MONEY: { label: "Orange Money", icon: "Smartphone", color: "text-orange-600 bg-orange-50 border-orange-200" },
  MTN_MOMO: { label: "MTN MoMo", icon: "Smartphone", color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  MOOV_MONEY: { label: "Moov Money", icon: "Smartphone", color: "text-blue-600 bg-blue-50 border-blue-200" },
  CARTE_VIREMENT: { label: "Carte / Virement", icon: "CreditCard", color: "text-indigo-600 bg-indigo-50 border-indigo-200" },
};

export const GARMENT_DEFECT_TAGS = [
  "Tache tenace",
  "Bouton manquant",
  "Déchirure",
  "Décoloration",
  "Fermeture défectueuse",
  "Tissu très fragile",
  "Brûlure / Accroc",
  "Déjà froissé",
  "Amidon fort demandé",
  "Pliage cintré",
];
