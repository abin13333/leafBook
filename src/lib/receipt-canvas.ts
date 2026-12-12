import { formatDateShort, formatMoney } from "./format";
import { getTemplate } from "./templates";
import type { BillBook, BillLeaf } from "./types";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderReceiptToPngBlob(book: BillBook, leaf: BillLeaf): Promise<Blob | null> {
  const tpl = getTemplate(book.template_id);
  const w = 720;
  const h = 620;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.fillStyle = tpl.headerBg;
  ctx.fillRect(0, 0, w, 128);

  let textX = 32;
  if (book.org_logo_url) {
    const logo = await loadImage(book.org_logo_url);
    if (logo) {
      ctx.drawImage(logo, 32, 26, 76, 76);
      textX = 124;
    }
  }

  ctx.fillStyle = tpl.headerText;
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText(book.org_name, textX, 52);
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(book.org_address.slice(0, 56), textX, 82);
  ctx.fillText(`Tel: ${book.org_phone}`, textX, 106);

  // Purpose strip
  ctx.fillStyle = tpl.barBg;
  ctx.fillRect(0, 128, w, 46);
  ctx.fillStyle = tpl.barText;
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(`RECEIPT • ${book.purpose}`, 32, 158);
  ctx.textAlign = "right";
  ctx.fillText(leaf.bill_number, w - 32, 158);
  ctx.textAlign = "left";

  // Meta
  ctx.fillStyle = "#475569";
  ctx.font = "17px system-ui, sans-serif";
  ctx.fillText(`Date: ${formatDateShort(leaf.issued_at)}`, 32, 212);
  ctx.textAlign = "right";
  ctx.fillText(`Mode: ${leaf.payment_mode}`, w - 32, 212);
  ctx.textAlign = "left";

  // Payer & notes
  ctx.fillStyle = "#0f172a";
  ctx.font = "18px system-ui, sans-serif";
  ctx.fillText("Received From:", 32, 260);
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText(leaf.payer_name, 185, 260);

  if (leaf.notes) {
    ctx.fillStyle = "#475569";
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText(`Remarks: ${leaf.notes}`, 32, 296);
  }

  // Amount box
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(32, 324, w - 64, 108);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 324, w - 64, 108);

  ctx.fillStyle = "#64748b";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("AMOUNT RECEIVED", 52, 354);
  ctx.fillStyle = "#334155";
  ctx.font = "italic 16px system-ui, sans-serif";
  ctx.fillText(leaf.amount_in_words.slice(0, 48), 52, 386);

  ctx.textAlign = "right";
  ctx.fillStyle = leaf.status === "VOID" ? "#dc2626" : tpl.accent;
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText(formatMoney(leaf.amount, book.currency_code), w - 52, 392);
  ctx.textAlign = "left";

  // Footer
  ctx.fillStyle = "#64748b";
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(`Verify Token: ${leaf.verification_token.slice(0, 12).toUpperCase()}`, 32, 535);
  ctx.fillText(`Collector: ${leaf.profiles?.full_name || "Team Member"}`, 32, 560);

  // Signature
  ctx.textAlign = "right";
  if (book.signature_type === "TYPED") {
    ctx.fillStyle = "#0f172a";
    ctx.font = "italic 30px Georgia, serif";
    ctx.fillText(book.signature_text || book.authorized_name, w - 32, 530);
  } else if (book.signature_url) {
    const sigImg = await loadImage(book.signature_url);
    if (sigImg) {
      ctx.drawImage(sigImg, w - 180, 470, 145, 62);
    }
  }
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText(book.authorized_name, w - 32, 564);
  ctx.textAlign = "left";

  if (leaf.status === "VOID") {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.28);
    ctx.strokeStyle = "rgba(220, 38, 38, 0.45)";
    ctx.lineWidth = 6;
    ctx.strokeRect(-180, -34, 360, 68);
    ctx.fillStyle = "rgba(220, 38, 38, 0.45)";
    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("VOID / CANCELLED", 0, 12);
    ctx.restore();
  }

  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}
