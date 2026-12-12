import type { PaymentMode, TemplateConfig } from "./types";

export const TEMPLATES: TemplateConfig[] = [
  {
    id: "classic",
    name: "Classic Receipt",
    desc: "Clean blue official receipt",
    headerBg: "#1e3a8a",
    headerText: "#ffffff",
    accent: "#2563eb",
    barBg: "#eff6ff",
    barText: "#1e40af",
    defaultPurpose: "General Receipt",
  },
  {
    id: "carol",
    name: "Church & Carol",
    desc: "Warm gold & festive border",
    headerBg: "#78350f",
    headerText: "#fef3c7",
    accent: "#d97706",
    barBg: "#fffbeb",
    barText: "#92400e",
    defaultPurpose: "Carol Service",
  },
  {
    id: "event",
    name: "Youth & Events",
    desc: "Bold emerald modern card",
    headerBg: "#065f46",
    headerText: "#ffffff",
    accent: "#059669",
    barBg: "#ecfdf5",
    barText: "#065f46",
    defaultPurpose: "Event Registration",
  },
  {
    id: "memo",
    name: "Cash Memo",
    desc: "Crisp monochrome ledger",
    headerBg: "#0f172a",
    headerText: "#f8fafc",
    accent: "#334155",
    barBg: "#f1f5f9",
    barText: "#0f172a",
    defaultPurpose: "Cash Payment",
  },
];

export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "INR (₹)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
];

export const PAYMENT_MODES: PaymentMode[] = ["Cash", "UPI", "Card", "Bank", "Cheque"];

export function getTemplate(id: string): TemplateConfig {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

export function getCurrencySymbol(code: string): string {
  return (CURRENCIES.find((c) => c.code === code) || CURRENCIES[0]).symbol;
}
