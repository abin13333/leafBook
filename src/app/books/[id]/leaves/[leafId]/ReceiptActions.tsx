"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Share2, Download, Printer, ArrowRight, Ban } from "lucide-react";
import { formatDateShort, formatMoney } from "@/lib/format";
import { renderReceiptToPngBlob } from "@/lib/receipt-canvas";
import { createClient } from "@/lib/supabase/client";
import type { BillBook, BillLeaf } from "@/lib/types";

interface ReceiptActionsProps {
  book: BillBook;
  leaf: BillLeaf;
  canVoid: boolean;
}

export function ReceiptActions({ book, leaf, canVoid }: ReceiptActionsProps) {
  const router = useRouter();
  const [showVoidModal, setShowVoidModal] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [voiding, setVoiding] = useState(false);
  const [err, setErr] = useState("");

  async function handleDownloadPng() {
    const blob = await renderReceiptToPngBlob(book, leaf);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${leaf.bill_number}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleShare() {
    const verifyUrl = `${window.location.origin}/verify/${leaf.verification_token}`;
    const summary = `Receipt ${leaf.bill_number}\n${book.org_name} (${book.purpose})\nReceived from: ${leaf.payer_name}\nAmount: ${formatMoney(leaf.amount, book.currency_code)} (${leaf.payment_mode})\nDate: ${formatDateShort(leaf.issued_at)}\nVerify: ${verifyUrl}`;

    try {
      const blob = await renderReceiptToPngBlob(book, leaf);
      if (blob) {
        const file = new File([blob], `${leaf.bill_number}.png`, { type: "image/png" });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: `Receipt ${leaf.bill_number}`,
            text: summary,
            files: [file],
          });
          return;
        }
      }
    } catch {
      // Fallback to WhatsApp URL
    }

    const phone = (leaf.payer_phone || "").replace(/\D/g, "");
    const waUrl = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(summary)}`
      : `https://wa.me/?text=${encodeURIComponent(summary)}`;
    window.open(waUrl, "_blank");
  }

  async function handleConfirmVoid(e: React.FormEvent) {
    e.preventDefault();
    setVoiding(true);
    setErr("");
    const supabase = createClient();
    const { error } = await supabase.rpc("void_bill_leaf", {
      p_leaf_id: leaf.id,
      p_reason: voidReason.trim() || "Cancelled by user",
    });
    setVoiding(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setShowVoidModal(false);
    router.refresh();
  }

  return (
    <div className="no-print mt-4 space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleShare}
          className="py-3 px-3 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          Share / WhatsApp
        </button>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="py-3 px-3 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4" />
          Download PNG
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="py-3 px-3 rounded-xl bg-white border border-slate-200 text-slate-800 font-bold text-sm flex items-center justify-center gap-2"
        >
          <Printer className="w-4 h-4" />
          Print / PDF
        </button>
        <Link
          href={`/books/${book.id}`}
          className="py-3 px-3 rounded-xl bg-white border border-slate-200 text-slate-800 font-bold text-sm flex items-center justify-center gap-2"
        >
          Next Leaf
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {leaf.status === "ISSUED" && canVoid && (
        <button
          type="button"
          onClick={() => setShowVoidModal(true)}
          className="w-full py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 font-bold text-sm flex items-center justify-center gap-2"
        >
          <Ban className="w-4 h-4" />
          Void / Cancel This Leaf
        </button>
      )}

      {showVoidModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-50 flex items-end justify-center"
          onClick={() => setShowVoidModal(false)}
        >
          <div
            className="w-full max-w-[460px] bg-white rounded-t-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base mb-1">Void Receipt {leaf.bill_number}?</h3>
            <p className="text-xs text-slate-500 mb-3">
              Serial number {leaf.bill_number} remains marked as cancelled so your book numbering
              stays auditable.
            </p>
            <form onSubmit={handleConfirmVoid} className="space-y-3">
              <input
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Reason (e.g. Wrong amount entered)"
                required
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
              />
              {err && <p className="text-xs text-red-600 font-semibold">{err}</p>}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowVoidModal(false)}
                  className="py-2.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-sm"
                >
                  Keep
                </button>
                <button
                  type="submit"
                  disabled={voiding}
                  className="py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm disabled:opacity-60"
                >
                  {voiding ? "Voiding..." : "Confirm Void"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
