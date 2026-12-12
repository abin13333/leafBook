"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReceiptCard } from "@/components/ReceiptCard";
import { SignatureInput, type SignatureValue } from "@/components/SignatureInput";
import { formatBillNumber, numberToWords } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { CURRENCIES, getTemplate, TEMPLATES } from "@/lib/templates";
import type { BillBook, BillLeaf } from "@/lib/types";

interface NewBookFormProps {
  userId: string;
  userName: string;
  initialTemplateId: string;
  sourceBook: BillBook | null;
}

async function uploadDataUrlAsset(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  dataUrl: string,
  prefix: string
): Promise<string | null> {
  if (!dataUrl.startsWith("data:")) return dataUrl || null;
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const path = `${userId}/${prefix}-${Date.now()}.png`;
  const { error } = await supabase.storage
    .from("receipt-assets")
    .upload(path, blob, { contentType: "image/png", upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from("receipt-assets").getPublicUrl(path).data.publicUrl;
}

type DateToken = "none" | "{YYYY}" | "{YY}" | "{YYYY}{SEP}{MM}";
type NumToken = "{NUM:3}" | "{NUM:4}" | "{NUM}";

function buildIdPattern(
  prefix: string,
  sep: string,
  dateToken: DateToken,
  numToken: NumToken
): string {
  const parts: string[] = [];
  const cleanPrefix = prefix.trim();
  if (cleanPrefix) parts.push(cleanPrefix);
  if (dateToken !== "none") {
    parts.push(dateToken.replace("{SEP}", sep || "-"));
  }
  parts.push(numToken);
  return parts.join(sep);
}

function parseIdPattern(pattern?: string): {
  mode: "default" | "custom";
  prefix: string;
  sep: string;
  dateToken: DateToken;
  numToken: NumToken;
} {
  if (!pattern || pattern === "{NUM:3}") {
    return { mode: "default", prefix: "MCYM", sep: "-", dateToken: "{YYYY}", numToken: "{NUM:3}" };
  }
  const sep = pattern.includes("/") ? "/" : pattern.includes("-") ? "-" : "";
  const numToken: NumToken = pattern.includes("{NUM:4}")
    ? "{NUM:4}"
    : pattern.includes("{NUM}")
    ? "{NUM}"
    : "{NUM:3}";
  let dateToken: DateToken = "none";
  if (pattern.includes("{YYYY}") && pattern.includes("{MM}")) dateToken = "{YYYY}{SEP}{MM}";
  else if (pattern.includes("{YYYY}")) dateToken = "{YYYY}";
  else if (pattern.includes("{YY}")) dateToken = "{YY}";

  const stripped = pattern
    .replace(/\{YYYY\}[-/]?\{MM\}/g, "")
    .replace(/\{YYYY\}|\{YY\}|\{MM\}|\{NUM:\d+\}|\{NUM\}/g, "")
    .replace(/[-/]+$/g, "")
    .replace(/^[-/]+/g, "");

  return {
    mode: "custom",
    prefix: stripped,
    sep,
    dateToken,
    numToken,
  };
}

export function NewBookForm({
  userId,
  userName,
  initialTemplateId,
  sourceBook,
}: NewBookFormProps) {
  const router = useRouter();
  const tplInit = sourceBook?.template_id || initialTemplateId || "classic";
  const tplDefault = getTemplate(tplInit);
  const parsedInit = parseIdPattern(sourceBook?.id_pattern);

  const [templateId, setTemplateId] = useState(tplInit);
  const [title, setTitle] = useState(sourceBook ? `${sourceBook.title} (Vol. 2)` : "");
  const [orgName, setOrgName] = useState(sourceBook?.org_name || "");
  const [orgAddress, setOrgAddress] = useState(sourceBook?.org_address || "");
  const [orgPhone, setOrgPhone] = useState(sourceBook?.org_phone || "");
  const [purpose, setPurpose] = useState(sourceBook?.purpose || tplDefault.defaultPurpose);
  const [currencyCode, setCurrencyCode] = useState(sourceBook?.currency_code || "INR");
  const [logoDataUrl, setLogoDataUrl] = useState(sourceBook?.org_logo_url || "");
  const [idMode, setIdMode] = useState<"default" | "custom">(parsedInit.mode);
  const [idPrefix, setIdPrefix] = useState(parsedInit.prefix);
  const [idSep, setIdSep] = useState(parsedInit.sep);
  const [idDateToken, setIdDateToken] = useState<DateToken>(parsedInit.dateToken);
  const [idNumToken, setIdNumToken] = useState<NumToken>(parsedInit.numToken);
  const [startNumber, setStartNumber] = useState(sourceBook?.next_number || 1);
  const [totalLeaves, setTotalLeaves] = useState(sourceBook?.total_leaves || 100);
  const [authorizedName, setAuthorizedName] = useState(
    sourceBook?.authorized_name || userName
  );
  const [sig, setSig] = useState<SignatureValue>({
    signatureType: sourceBook?.signature_type || "TYPED",
    signatureText: sourceBook?.signature_text || userName,
    signatureFont: sourceBook?.signature_font || "script",
    signatureDataUrl: sourceBook?.signature_url || "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 200 / img.width);
        const c = document.createElement("canvas");
        c.width = img.width * scale;
        c.height = img.height * scale;
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        setLogoDataUrl(c.toDataURL("image/png"));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  const activePattern =
    idMode === "default"
      ? "{NUM:3}"
      : buildIdPattern(idPrefix, idSep, idDateToken, idNumToken);
  const firstBillNo = formatBillNumber(activePattern, startNumber);
  const secondBillNo = formatBillNumber(activePattern, startNumber + 1);
  const thirdBillNo = formatBillNumber(activePattern, startNumber + 2);

  const previewBook: BillBook = {
    id: "preview",
    owner_id: userId,
    template_id: templateId,
    title: title || "Bill Book",
    org_name: orgName || "Your Organization Name",
    org_address: orgAddress || "Address Line, City",
    org_phone: orgPhone || "+91 98765 43210",
    org_logo_url: logoDataUrl || null,
    purpose: purpose || "Purpose",
    authorized_name: authorizedName || "Authorized Signatory",
    signature_type: sig.signatureType,
    signature_text: sig.signatureText || null,
    signature_font: sig.signatureFont,
    signature_url: sig.signatureDataUrl || null,
    currency_code: currencyCode,
    id_pattern: activePattern,
    start_number: startNumber,
    next_number: startNumber,
    total_leaves: totalLeaves,
    used_leaves: 0,
    total_collected: 0,
    invite_code: "PREVIEW",
    status: "ACTIVE",
    created_at: new Date().toISOString(),
  };

  const sampleLeaf: BillLeaf = {
    id: "preview",
    book_id: "preview",
    sequence_number: startNumber,
    bill_number: firstBillNo,
    issued_at: new Date().toISOString(),
    issued_by: userId,
    payer_name: "Sample Payer Name",
    payer_phone: null,
    payer_email: null,
    amount: 500,
    amount_in_words: numberToWords(500, currencyCode),
    payment_mode: "UPI",
    payment_ref: null,
    notes: null,
    status: "ISSUED",
    void_reason: null,
    voided_at: null,
    verification_token: "PREVIEW",
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (sig.signatureType === "TYPED" && !sig.signatureText.trim()) {
      setError("Please enter signature text.");
      return;
    }
    if (sig.signatureType !== "TYPED" && !sig.signatureDataUrl) {
      setError(
        sig.signatureType === "DRAWN"
          ? "Please draw your signature."
          : "Please upload a signature image."
      );
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const uploadedLogoUrl = logoDataUrl
        ? await uploadDataUrlAsset(supabase, userId, logoDataUrl, "logo")
        : null;
      const uploadedSigUrl =
        sig.signatureType !== "TYPED" && sig.signatureDataUrl
          ? await uploadDataUrlAsset(supabase, userId, sig.signatureDataUrl, "sig")
          : null;

      const { data, error: insertErr } = await supabase
        .from("bill_books")
        .insert({
          owner_id: userId,
          template_id: templateId,
          title: title.trim(),
          org_name: orgName.trim(),
          org_address: orgAddress.trim(),
          org_phone: orgPhone.trim(),
          org_logo_url: uploadedLogoUrl,
          purpose: purpose.trim(),
          authorized_name: authorizedName.trim(),
          signature_type: sig.signatureType,
          signature_text: sig.signatureType === "TYPED" ? sig.signatureText.trim() : null,
          signature_font: sig.signatureFont,
          signature_url: uploadedSigUrl,
          currency_code: currencyCode,
          id_pattern: activePattern,
          start_number: startNumber,
          next_number: startNumber,
          total_leaves: totalLeaves,
        })
        .select("id")
        .single();

      if (insertErr || !data) {
        throw new Error(insertErr?.message || "Failed to create bill book");
      }

      router.push(`/books/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save book");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-[15px] font-bold mb-2">1. Template Style</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTemplateId(t.id)}
              className={`bg-white rounded-2xl p-2.5 text-left border-2 transition ${
                templateId === t.id ? "border-blue-600 bg-blue-50/40" : "border-slate-200"
              }`}
            >
              <div
                className="h-10 rounded-lg p-2 flex flex-col justify-between text-[10px] font-bold mb-1.5"
                style={{ backgroundColor: t.headerBg, color: t.headerText }}
              >
                <span>RECEIPT #001</span>
                <span className="opacity-85">{t.defaultPurpose}</span>
              </div>
              <div className="text-xs font-bold">{t.name}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="text-[15px] font-bold">2. Book &amp; Header Details</h2>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Book Title <span className="text-red-600">*</span>
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. MCYM Bill Book"
            required
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Organization Name <span className="text-red-600">*</span>
          </label>
          <input
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="e.g. MCYM St. Mary's Unit"
            required
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Address <span className="text-red-600">*</span>
          </label>
          <textarea
            value={orgAddress}
            onChange={(e) => setOrgAddress(e.target.value)}
            placeholder="Full address shown on receipt header"
            required
            rows={2}
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number <span className="text-red-600">*</span>
            </label>
            <input
              type="tel"
              value={orgPhone}
              onChange={(e) => setOrgPhone(e.target.value)}
              placeholder="+91 98765 43210"
              required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
            <select
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white outline-none focus:border-blue-600"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Purpose <span className="text-red-600">*</span>
          </label>
          <input
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="e.g. Carol Service"
            required
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Organization Logo (Optional)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleLogoChange}
            className="w-full p-2 border border-slate-200 rounded-xl text-xs bg-white"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="text-[15px] font-bold">3. Bill ID Pattern &amp; Size</h2>

        <div className="flex bg-slate-200 p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setIdMode("default")}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg ${
              idMode === "default" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            Default (001, 002)
          </button>
          <button
            type="button"
            onClick={() => setIdMode("custom")}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg ${
              idMode === "custom" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            Custom ID Format
          </button>
        </div>

        {idMode === "custom" && (
          <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prefix
                </label>
                <input
                  value={idPrefix}
                  onChange={(e) => setIdPrefix(e.target.value.toUpperCase())}
                  placeholder="e.g. MCYM"
                  maxLength={16}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold uppercase outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Separator
                </label>
                <select
                  value={idSep}
                  onChange={(e) => setIdSep(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                >
                  <option value="-">Dash ( - )</option>
                  <option value="/">Slash ( / )</option>
                  <option value="">None</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Include Date
                </label>
                <select
                  value={idDateToken}
                  onChange={(e) => setIdDateToken(e.target.value as DateToken)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                >
                  <option value="none">No Date</option>
                  <option value="{YYYY}">Year (2026)</option>
                  <option value="{YYYY}{SEP}{MM}">Year &amp; Month</option>
                  <option value="{YY}">Short Year (26)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Number Digits
                </label>
                <select
                  value={idNumToken}
                  onChange={(e) => setIdNumToken(e.target.value as NumToken)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
                >
                  <option value="{NUM:3}">3 digits (001)</option>
                  <option value="{NUM:4}">4 digits (0001)</option>
                  <option value="{NUM}">Plain (1, 2, 3)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Starting Number</label>
            <input
              type="number"
              min={1}
              value={startNumber}
              onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
              required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Total Leaves</label>
            <input
              type="number"
              min={5}
              max={1000}
              value={totalLeaves}
              onChange={(e) => setTotalLeaves(Math.max(5, Number(e.target.value) || 100))}
              required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
            />
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900">
          Sequence preview:{" "}
          <strong>
            {firstBillNo}, {secondBillNo}, {thirdBillNo}
          </strong>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="text-[15px] font-bold">
          4. Authorized Signature <span className="text-red-600">*</span>
        </h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Authorized Person Name / Designation <span className="text-red-600">*</span>
          </label>
          <input
            value={authorizedName}
            onChange={(e) => setAuthorizedName(e.target.value)}
            placeholder="e.g. Fr. Thomas (Treasurer)"
            required
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
          />
        </div>
        <SignatureInput value={sig} onChange={setSig} />
      </div>

      <div>
        <h2 className="text-[15px] font-bold mb-2">Live Header Preview</h2>
        <ReceiptCard book={previewBook} leaf={sampleLeaf} isPreview />
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full py-3.5 rounded-xl bg-blue-600 text-white font-bold text-sm shadow-sm disabled:opacity-60"
      >
        {saving ? "Creating Book..." : `Create ${totalLeaves}-Leaf Bill Book`}
      </button>
    </form>
  );
}
