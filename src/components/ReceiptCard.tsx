import Link from "next/link";
import { formatDateShort, formatMoney } from "@/lib/format";
import { getTemplate } from "@/lib/templates";
import type { BillBook, BillLeaf } from "@/lib/types";

interface ReceiptCardProps {
  book: BillBook;
  leaf: BillLeaf;
  isPreview?: boolean;
}

function MiniQrSvg({ seed }: { seed: string }) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;

  const rects: React.ReactElement[] = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const corner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const on = corner || (((hash >> ((r * 7 + c) % 24)) ^ (r + c)) & 1) === 1;
      if (on) {
        rects.push(
          <rect key={`${r}-${c}`} x={c * 5} y={r * 5} width="4.5" height="4.5" fill="#0f172a" rx="0.6" />
        );
      }
    }
  }

  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 35 35"
      className="bg-white p-0.5 border border-slate-300 rounded"
    >
      {rects}
    </svg>
  );
}

export function ReceiptCard({ book, leaf, isPreview = false }: ReceiptCardProps) {
  const tpl = getTemplate(book.template_id);
  const isVoid = leaf.status === "VOID";

  return (
    <div className="relative bg-white rounded-2xl border border-slate-300 overflow-hidden shadow-md">
      {isVoid && (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 text-2xl font-black tracking-widest text-red-600/35 border-4 border-red-600/35 px-3 py-1.5 rounded-lg whitespace-nowrap">
          VOID / CANCELLED
        </div>
      )}

      {/* Header */}
      <div
        className="p-4 flex items-center gap-3"
        style={{ backgroundColor: tpl.headerBg, color: tpl.headerText }}
      >
        {book.org_logo_url && (
          <img
            src={book.org_logo_url}
            alt="Logo"
            className="w-12 h-12 rounded-xl object-cover bg-white/90 border border-black/10 shrink-0"
          />
        )}
        <div className="min-w-0">
          <h3 className="font-extrabold text-base leading-tight">{book.org_name}</h3>
          <p className="text-[11px] opacity-90 leading-snug mt-0.5">
            {book.org_address}
            <br />
            Tel: {book.org_phone}
          </p>
        </div>
      </div>

      {/* Purpose Bar */}
      <div
        className="px-4 py-2 text-xs font-bold flex justify-between items-center border-y border-dashed border-black/15"
        style={{ backgroundColor: tpl.barBg, color: tpl.barText }}
      >
        <span>RECEIPT • {book.purpose}</span>
        <span>{leaf.bill_number}</span>
      </div>

      {/* Body */}
      <div className="p-4 text-[13px] space-y-2">
        <div className="flex justify-between text-xs text-slate-500 pb-1">
          <span>
            Date: <strong className="text-slate-900">{formatDateShort(leaf.issued_at)}</strong>
          </span>
          <span>
            Mode: <strong className="text-slate-900">{leaf.payment_mode}</strong>
          </span>
        </div>

        <div className="flex justify-between gap-2 py-1.5 border-b border-dotted border-slate-200">
          <span className="text-xs text-slate-500 shrink-0">Received from</span>
          <span className="font-bold text-right break-words">{leaf.payer_name}</span>
        </div>

        {leaf.payment_ref && (
          <div className="flex justify-between gap-2 py-1.5 border-b border-dotted border-slate-200">
            <span className="text-xs text-slate-500 shrink-0">Ref / Txn ID</span>
            <span className="font-bold text-right">{leaf.payment_ref}</span>
          </div>
        )}

        {leaf.notes && (
          <div className="flex justify-between gap-2 py-1.5 border-b border-dotted border-slate-200">
            <span className="text-xs text-slate-500 shrink-0">Remarks</span>
            <span className="font-bold text-right">{leaf.notes}</span>
          </div>
        )}

        <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center gap-3">
          <div>
            <div className="text-[11px] font-semibold text-slate-500">Amount Received</div>
            <div className="text-[11px] italic text-slate-600 mt-0.5">{leaf.amount_in_words}</div>
          </div>
          <div
            className="text-2xl font-black shrink-0"
            style={{ color: isVoid ? "#dc2626" : tpl.accent }}
          >
            {formatMoney(leaf.amount, book.currency_code)}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 flex justify-between items-end gap-3 border-t border-dashed border-slate-300">
        {isPreview ? (
          <div className="text-[10px] text-slate-500 space-y-1">
            <MiniQrSvg seed="PREVIEW" />
            <div>Verify: Preview</div>
          </div>
        ) : (
          <Link
            href={`/verify/${leaf.verification_token}`}
            className="text-[10px] text-slate-500 space-y-1 hover:text-blue-600"
          >
            <MiniQrSvg seed={leaf.verification_token} />
            <div>
              Verify:{" "}
              <strong className="text-slate-800">
                {leaf.verification_token.slice(0, 8).toUpperCase()}
              </strong>
            </div>
            <div>Collector: {leaf.profiles?.full_name || "Member"}</div>
          </Link>
        )}

        <div className="text-right min-w-[120px]">
          {book.signature_type === "TYPED" ? (
            <div
              className={`text-xl leading-tight sig-font-${book.signature_font || "script"}`}
            >
              {book.signature_text || book.authorized_name}
            </div>
          ) : book.signature_url ? (
            <img
              src={book.signature_url}
              alt="Signature"
              className="max-h-11 max-w-[130px] object-contain ml-auto"
            />
          ) : null}
          <div className="text-[11px] font-bold border-t border-slate-300 pt-1 mt-1">
            {book.authorized_name}
          </div>
        </div>
      </div>
    </div>
  );
}
