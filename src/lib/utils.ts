import type { OrderStatus } from "@/types";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Normalisasi nomor HP Indonesia agar 08xx, 628xx, dan +628xx dianggap sama.
 * Output standar: "628xxxxxxxxxx" (hanya digit).
 */
export function normalizePhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function isValidIndonesianPhone(rawPhone: string): boolean {
  const normalized = normalizePhone(rawPhone);
  return /^628[1-9][0-9]{7,11}$/.test(normalized);
}

/**
 * Sensor nama pelanggan untuk halaman lacak publik.
 * Contoh: "Budi Santoso" -> "B*** S******"
 */
export function maskCustomerName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (part.length <= 1) return "*";
      if (part.length === 2) return `${part[0]}*`;
      return `${part[0]}${"*".repeat(Math.min(part.length - 1, 6))}`;
    })
    .join(" ");
}

/**
 * Sensor nomor HP untuk tampilan publik.
 * Contoh: "6281234567890" -> "0812****7890"
 */
export function maskPhone(phone: string): string {
  const normalized = normalizePhone(phone);
  const local = normalized.startsWith("62") ? `0${normalized.slice(2)}` : normalized;
  if (local.length < 8) return "****";
  return `${local.slice(0, 4)}****${local.slice(-4)}`;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; stepIndex: number }
> = {
  pending: {
    label: "Menunggu Bayar",
    colorClass: "bg-amber-100 text-amber-800 border-amber-200",
    stepIndex: 0,
  },
  paid: {
    label: "Sudah Dibayar",
    colorClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    stepIndex: 1,
  },
  processing: {
    label: "Diproses",
    colorClass: "bg-blue-100 text-blue-800 border-blue-200",
    stepIndex: 1,
  },
  shipped: {
    label: "Dikirim",
    colorClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    stepIndex: 2,
  },
  completed: {
    label: "Selesai",
    colorClass: "bg-green-100 text-green-800 border-green-200",
    stepIndex: 3,
  },
  cancelled: {
    label: "Dibatalkan",
    colorClass: "bg-red-100 text-red-800 border-red-200",
    stepIndex: -1,
  },
};

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `JRS-${y}${m}${d}-${rand}`;
}

export const COURIER_LIST = [
  { code: "jne", name: "JNE Express" },
  { code: "jnt", name: "J&T Express" },
  { code: "sicepat", name: "SiCepat" },
  { code: "anteraja", name: "AnterAja" },
  { code: "pos", name: "POS Indonesia" },
  { code: "tiki", name: "TIKI" },
  { code: "ninja", name: "Ninja Xpress" },
] as const;

export function formatDateTimeID(isoString: string | null | undefined): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
