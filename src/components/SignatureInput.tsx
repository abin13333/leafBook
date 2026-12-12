"use client";

import { useEffect, useRef, useState } from "react";
import type { SignatureFont, SignatureType } from "@/lib/types";

export interface SignatureValue {
  signatureType: SignatureType;
  signatureText: string;
  signatureFont: SignatureFont;
  signatureDataUrl: string;
}

interface SignatureInputProps {
  value: SignatureValue;
  onChange: (next: SignatureValue) => void;
}

export function SignatureInput({ value, onChange }: SignatureInputProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const initializedRef = useRef(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (value.signatureType !== "DRAWN" || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || initializedRef.current) return;

    initializedRef.current = true;
    canvas.width = rect.width * 2;
    canvas.height = 120 * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
  }, [value.signatureType]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  }

  function handlePointerUp() {
    if (!drawingRef.current || !canvasRef.current) return;
    drawingRef.current = false;
    if (hasDrawn) {
      onChange({ ...value, signatureDataUrl: canvasRef.current.toDataURL("image/png") });
    }
  }

  function clearCanvas() {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasDrawn(false);
    onChange({ ...value, signatureDataUrl: "" });
  }

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 320 / img.width);
        const c = document.createElement("canvas");
        c.width = img.width * scale;
        c.height = img.height * scale;
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        onChange({ ...value, signatureDataUrl: c.toDataURL("image/png") });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-3">
      <div className="flex bg-slate-200 p-1 rounded-xl gap-1">
        {(["TYPED", "DRAWN", "UPLOADED"] as SignatureType[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onChange({ ...value, signatureType: tab })}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
              value.signatureType === tab
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600"
            }`}
          >
            {tab === "TYPED" ? "Type" : tab === "DRAWN" ? "Draw" : "Upload"}
          </button>
        ))}
      </div>

      {value.signatureType === "TYPED" && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Signature Text</label>
              <input
                value={value.signatureText}
                onChange={(e) => onChange({ ...value, signatureText: e.target.value })}
                placeholder="Your signature"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Font Style</label>
              <select
                value={value.signatureFont}
                onChange={(e) =>
                  onChange({ ...value, signatureFont: e.target.value as SignatureFont })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white outline-none focus:border-blue-600"
              >
                <option value="script">Brush Script</option>
                <option value="serif">Classic Serif</option>
                <option value="modern">Modern Italic</option>
              </select>
            </div>
          </div>
          <div
            className={`p-3 border border-slate-200 rounded-xl bg-white text-center text-2xl min-h-[58px] flex items-center justify-center sig-font-${value.signatureFont}`}
          >
            {value.signatureText || "Signature"}
          </div>
        </div>
      )}

      {value.signatureType === "DRAWN" && (
        <div className="border-2 border-dashed border-slate-300 rounded-xl bg-white overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="w-full h-[120px] block touch-none cursor-crosshair"
          />
          <div className="flex justify-between items-center px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
            <span>Draw with finger or mouse</span>
            <button type="button" onClick={clearCanvas} className="text-blue-600 font-semibold">
              Clear
            </button>
          </div>
        </div>
      )}

      {value.signatureType === "UPLOADED" && (
        <div className="space-y-2">
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="w-full p-2 border border-slate-200 rounded-xl text-sm bg-white"
          />
          {value.signatureDataUrl && (
            <div className="p-2 border border-slate-200 rounded-xl bg-white flex justify-center">
              <img src={value.signatureDataUrl} alt="Signature preview" className="max-h-14 object-contain" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
