import { getCurrencySymbol } from "./templates";
import type { BillBook, BillLeaf } from "./types";

export function formatMoney(amount: number | string, currencyCode = "INR"): string {
  const sym = getCurrencySymbol(currencyCode);
  const num = Number(amount || 0);
  return `${sym}${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBillNumber(pattern: string, seq: number): string {
  const d = new Date();
  const yyyy = String(d.getFullYear());
  const yy = yyyy.slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  let out = (pattern || "{NUM:3}")
    .replace(/\{YYYY\}/g, yyyy)
    .replace(/\{YY\}/g, yy)
    .replace(/\{MM\}/g, mm)
    .replace(/\{NUM:(\d+)\}/g, (_, width) => String(seq).padStart(Number(width), "0"))
    .replace(/\{NUM\}/g, String(seq));

  if (!/\{NUM/.test(pattern || "")) {
    out = `${out}${String(seq).padStart(3, "0")}`;
  }
  return out;
}

export function numberToWords(num: number, currencyCode = "INR"): string {
  const n = Math.floor(Number(num) || 0);
  if (n <= 0) return "Zero Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const twoDigits = (v: number) =>
    v < 20 ? ones[v] : tens[Math.floor(v / 10)] + (v % 10 ? ` ${ones[v % 10]}` : "");

  const threeDigits = (v: number) => {
    if (v === 0) return "";
    if (v < 100) return twoDigits(v);
    return `${ones[Math.floor(v / 100)]} Hundred${v % 100 ? ` ${twoDigits(v % 100)}` : ""}`;
  };

  let words = "";
  let rem = n;

  if (currencyCode === "INR") {
    const crore = Math.floor(rem / 10000000); rem %= 10000000;
    const lakh = Math.floor(rem / 100000); rem %= 100000;
    const thousand = Math.floor(rem / 1000); rem %= 1000;
    if (crore) words += `${threeDigits(crore)} Crore `;
    if (lakh) words += `${twoDigits(lakh)} Lakh `;
    if (thousand) words += `${twoDigits(thousand)} Thousand `;
    if (rem) words += threeDigits(rem);
    return `Rupees ${words.trim()} Only`;
  }

  const million = Math.floor(rem / 1000000); rem %= 1000000;
  const thousand = Math.floor(rem / 1000); rem %= 1000;
  if (million) words += `${threeDigits(million)} Million `;
  if (thousand) words += `${threeDigits(thousand)} Thousand `;
  if (rem) words += threeDigits(rem);
  return `${words.trim()} ${currencyCode} Only`;
}

export function exportBookCsv(book: BillBook, leaves: BillLeaf[]): void {
  const headers = [
    "Bill Number",
    "Date",
    "Payer Name",
    "Phone",
    "Amount",
    "Payment Mode",
    "Ref ID",
    "Collector",
    "Status",
    "Void Reason",
  ];
  const rows = leaves.map((l) => [
    l.bill_number,
    formatDateShort(l.issued_at),
    l.payer_name,
    l.payer_phone || "",
    String(l.amount),
    l.payment_mode,
    l.payment_ref || "",
    l.profiles?.full_name || l.issued_by,
    l.status,
    l.void_reason || "",
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${book.title.replace(/\s+/g, "_")}_leaves.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
