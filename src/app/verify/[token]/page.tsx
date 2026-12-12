import Link from "next/link";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { PublicReceipt } from "@/lib/types";

export default async function VerifyReceiptPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createClient();

  const { data } = await supabase.rpc("get_public_receipt", {
    p_token: token,
  });

  const receipt = (data as PublicReceipt | null) || null;

  return (
    <div className="min-h-screen flex flex-col justify-center p-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        {!receipt ? (
          <div className="text-center py-6">
            <ShieldAlert className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h1 className="font-bold text-lg text-slate-900">Receipt Not Found</h1>
            <p className="text-xs text-slate-500 mt-1">
              This verification link is invalid or does not exist.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              {receipt.status === "VOID" ? (
                <ShieldAlert className="w-7 h-7 text-red-600 shrink-0" />
              ) : (
                <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0" />
              )}
              <div>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    receipt.status === "VOID"
                      ? "bg-red-50 text-red-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {receipt.status === "VOID" ? "VOIDED RECEIPT" : "VERIFIED AUTHENTIC RECEIPT"}
                </span>
                <h1 className="font-extrabold text-base mt-1">{receipt.bill_number}</h1>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div>
                <span className="text-slate-500">Organization:</span>{" "}
                <strong className="text-slate-900">{receipt.org_name}</strong>
              </div>
              <div>
                <span className="text-slate-500">Purpose:</span>{" "}
                <strong className="text-slate-900">{receipt.purpose}</strong>
              </div>
              <div>
                <span className="text-slate-500">Received From:</span>{" "}
                <strong className="text-slate-900">{receipt.payer_name}</strong>
              </div>
              <div>
                <span className="text-slate-500">Amount:</span>{" "}
                <strong className="text-emerald-700 text-sm">
                  {formatMoney(receipt.amount, receipt.currency_code)}
                </strong>{" "}
                ({receipt.payment_mode})
              </div>
              <div className="italic text-slate-600">{receipt.amount_in_words}</div>
              <div>
                <span className="text-slate-500">Issued:</span>{" "}
                <strong className="text-slate-900">{formatDateTime(receipt.issued_at)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Authorized By:</span>{" "}
                <strong className="text-slate-900">{receipt.authorized_name}</strong>
              </div>
              {receipt.status === "VOID" && receipt.void_reason && (
                <div className="text-red-700 font-semibold">
                  Void Reason: {receipt.void_reason}
                </div>
              )}
            </div>
          </div>
        )}

        <Link
          href="/"
          className="mt-4 block text-center w-full py-2.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-xs"
        >
          Open LeafBook
        </Link>
      </div>
    </div>
  );
}
