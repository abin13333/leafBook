"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Check } from "lucide-react";
import {
  exportBookCsv,
  formatBillNumber,
  formatDateShort,
  formatMoney,
  numberToWords,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { getCurrencySymbol, getTemplate, PAYMENT_MODES } from "@/lib/templates";
import type { BillBook, BillLeaf, BookMember, PaymentMode } from "@/lib/types";

interface BookWorkspaceProps {
  userId: string;
  book: BillBook;
  leaves: BillLeaf[];
  members: BookMember[];
}

export function BookWorkspace({ userId, book, leaves, members }: BookWorkspaceProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"issue" | "history" | "team">("issue");
  const tpl = getTemplate(book.template_id);
  const isFull = book.used_leaves >= book.total_leaves;
  const isOwner = book.owner_id === userId;
  const nextBillNo = formatBillNumber(book.id_pattern, book.next_number);

  // Issue Leaf Form State
  const [payerName, setPayerName] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("Cash");
  const [payerPhone, setPayerPhone] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [issuedDate, setIssuedDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [issueErr, setIssueErr] = useState("");

  // History search & Invite copy
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const parsedAmount = parseFloat(amount);
  const wordsHint =
    !isNaN(parsedAmount) && parsedAmount > 0
      ? numberToWords(parsedAmount, book.currency_code)
      : "";

  async function handleIssueLeaf(e: React.FormEvent) {
    e.preventDefault();
    setIssueErr("");
    if (!payerName.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      setIssueErr("Please enter a valid payer name and amount.");
      return;
    }

    setIssuing(true);
    const supabase = createClient();
    const issuedAt = issuedDate
      ? new Date(`${issuedDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString()
      : new Date().toISOString();

    const { data, error } = await supabase.rpc("issue_bill_leaf", {
      p_book_id: book.id,
      p_payer_name: payerName.trim(),
      p_amount: parsedAmount,
      p_amount_in_words: numberToWords(parsedAmount, book.currency_code),
      p_payment_mode: paymentMode,
      p_payer_phone: payerPhone.trim() || null,
      p_payer_email: null,
      p_payment_ref: paymentRef.trim() || null,
      p_notes: notes.trim() || null,
      p_issued_at: issuedAt,
    });

    setIssuing(false);
    if (error || !data) {
      setIssueErr(error?.message || "Could not issue bill leaf.");
      return;
    }

    router.push(`/books/${book.id}/leaves/${data.id}`);
    router.refresh();
  }

  const filteredLeaves = leaves.filter((l) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      l.payer_name.toLowerCase().includes(q) ||
      l.bill_number.toLowerCase().includes(q)
    );
  });

  function copyInvite() {
    navigator.clipboard?.writeText(book.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div>
      <div className="flex bg-slate-200 p-1 rounded-xl gap-1 mb-3.5">
        <button
          type="button"
          onClick={() => setTab("issue")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
            tab === "issue" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          }`}
        >
          Next Leaf
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
            tab === "history" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          }`}
        >
          History ({book.used_leaves})
        </button>
        <button
          type="button"
          onClick={() => setTab("team")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
            tab === "team" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          }`}
        >
          Team &amp; Book
        </button>
      </div>

      {tab === "issue" && (
        <>
          {isFull ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold mb-2">
                Book Completed • {book.used_leaves}/{book.total_leaves}
              </span>
              <h3 className="font-bold text-base mb-1">All leaves in this book are used</h3>
              <p className="text-xs text-slate-500 mb-4">
                Total collected:{" "}
                <strong>{formatMoney(book.total_collected, book.currency_code)}</strong>.
                <br />
                Create the next volume continuing from #{book.next_number}.
              </p>
              {isOwner ? (
                <Link
                  href={`/books/new?cloneFrom=${book.id}`}
                  className="inline-block w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm"
                >
                  Create Next Volume (Starts #{book.next_number})
                </Link>
              ) : (
                <p className="text-xs text-slate-500">
                  Ask the book owner to create the next volume.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Constant Book Header */}
              <div className="bg-white rounded-2xl border border-slate-300 overflow-hidden shadow-sm">
                <div
                  className="p-3.5 flex items-center gap-3"
                  style={{ backgroundColor: tpl.headerBg, color: tpl.headerText }}
                >
                  {book.org_logo_url && (
                    <img
                      src={book.org_logo_url}
                      alt="Logo"
                      className="w-11 h-11 rounded-xl object-cover bg-white/90 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm leading-tight">{book.org_name}</div>
                    <div className="text-[11px] opacity-90 truncate">
                      {book.org_address} • {book.org_phone}
                    </div>
                  </div>
                </div>
                <div
                  className="px-3.5 py-2 text-xs font-bold flex justify-between items-center border-t border-dashed border-black/15"
                  style={{ backgroundColor: tpl.barBg, color: tpl.barText }}
                >
                  <span>{book.purpose}</span>
                  <span>
                    Leaf #{book.used_leaves + 1} of {book.total_leaves} •{" "}
                    <strong>{nextBillNo}</strong>
                  </span>
                </div>
              </div>

              {/* Variable Leaf Form */}
              <form
                onSubmit={handleIssueLeaf}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Received With Thanks From (Name) <span className="text-red-600">*</span>
                  </label>
                  <input
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Enter payer / donor name"
                    required
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount ({getCurrencySymbol(book.currency_code)}){" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    required
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xl font-extrabold outline-none focus:border-blue-600"
                  />
                  {wordsHint && (
                    <p className="text-xs text-blue-600 font-semibold mt-1">{wordsHint}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payment Mode
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PAYMENT_MODES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMode(m)}
                        className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                          paymentMode === m
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Payer Phone (WhatsApp)
                    </label>
                    <input
                      type="tel"
                      value={payerPhone}
                      onChange={(e) => setPayerPhone(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ref / Txn ID
                    </label>
                    <input
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={issuedDate}
                      onChange={(e) => setIssuedDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Notes / Remarks
                    </label>
                    <input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional note"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                {issueErr && <p className="text-xs font-semibold text-red-600">{issueErr}</p>}

                <button
                  type="submit"
                  disabled={issuing}
                  className="w-full py-3.5 rounded-xl bg-blue-600 text-white font-bold text-sm disabled:opacity-60"
                >
                  {issuing ? "Issuing Receipt..." : `Issue Bill ${nextBillNo} →`}
                </button>
              </form>
            </div>
          )}
        </>
      )}

      {tab === "history" && (
        <div>
          <div className="flex gap-2 mb-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or Bill ID..."
              className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
            />
            <button
              type="button"
              onClick={() => exportBookCsv(book, leaves)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
            >
              Export CSV
            </button>
          </div>

          {filteredLeaves.length === 0 ? (
            <div className="text-center py-8 bg-white border border-dashed border-slate-300 rounded-2xl text-xs text-slate-500">
              No receipts found.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLeaves.map((l) => {
                const isVoid = l.status === "VOID";
                return (
                  <Link
                    key={l.id}
                    href={`/books/${book.id}/leaves/${l.id}`}
                    className={`flex justify-between items-center p-3.5 bg-white border border-slate-200 rounded-xl ${
                      isVoid ? "opacity-65" : ""
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-bold text-sm truncate">
                        {l.bill_number} • {l.payer_name}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {formatDateShort(l.issued_at)} • {l.payment_mode} • By{" "}
                        {l.profiles?.full_name || "Member"}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-extrabold text-sm ${
                          isVoid ? "line-through text-red-600" : "text-emerald-600"
                        }`}
                      >
                        {formatMoney(l.amount, book.currency_code)}
                      </div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isVoid ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "team" && (
        <div className="space-y-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-1.5">
              <h3 className="font-bold text-sm">Multi-Collector Invite Code</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold">
                {members.length} Member{members.length === 1 ? "" : "s"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Share this code with team members. When they tap <strong>Join</strong>, they can
              issue sequential receipts into this same book.
            </p>
            <div className="flex gap-2 items-center">
              <div className="flex-1 py-2.5 px-3 bg-slate-50 border border-dashed border-blue-500 rounded-xl font-extrabold text-lg tracking-widest text-center">
                {book.invite_code}
              </div>
              <button
                type="button"
                onClick={copyInvite}
                className="px-4 py-3 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <h3 className="font-bold text-sm mb-2">Collectors Breakdown</h3>
            <div className="divide-y divide-slate-100">
              {members.map((m) => {
                const issued = leaves.filter(
                  (l) => l.issued_by === m.user_id && l.status === "ISSUED"
                );
                const sum = issued.reduce((acc, l) => acc + Number(l.amount), 0);
                return (
                  <div key={m.id} className="py-2.5 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-sm">
                        {m.profiles?.full_name || "Member"}{" "}
                        <span className="ml-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {m.role}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {issued.length} receipt{issued.length === 1 ? "" : "s"} issued
                      </div>
                    </div>
                    <div className="font-extrabold text-sm text-emerald-600">
                      {formatMoney(sum, book.currency_code)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
            <h3 className="font-bold text-sm mb-1.5">Book Summary</h3>
            <p className="text-xs text-slate-600">
              Organization: <strong>{book.org_name}</strong>
            </p>
            <p className="text-xs text-slate-600">
              Pattern: <strong>{book.id_pattern}</strong> (Next #{book.next_number})
            </p>
            <p className="text-xs text-slate-600">
              Progress:{" "}
              <strong>
                {book.used_leaves} / {book.total_leaves}
              </strong>
            </p>
            <p className="text-xs text-slate-600 pb-2">
              Total Collected:{" "}
              <strong>{formatMoney(book.total_collected, book.currency_code)}</strong>
            </p>
            {isOwner && (
              <Link
                href={`/books/new?cloneFrom=${book.id}`}
                className="block text-center w-full py-2.5 rounded-xl bg-slate-100 border border-slate-200 font-bold text-xs text-slate-800"
              >
                Create Next Volume (Starts #{book.next_number})
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
