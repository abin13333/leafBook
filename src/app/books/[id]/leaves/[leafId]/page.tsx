import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ReceiptCard } from "@/components/ReceiptCard";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { BillBook, BillLeaf } from "@/lib/types";
import { ReceiptActions } from "./ReceiptActions";

export default async function LeafDetailPage({
  params,
}: {
  params: Promise<{ id: string; leafId: string }>;
}) {
  const { id, leafId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: book }, { data: leaf }] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", user.id).single(),
    supabase.from("bill_books").select("*").eq("id", id).single(),
    supabase
      .from("bill_leaves")
      .select("*, profiles:issued_by(id, full_name, email)")
      .eq("id", leafId)
      .eq("book_id", id)
      .single(),
  ]);

  if (!book || !leaf) notFound();

  const typedBook = book as BillBook;
  const typedLeaf = leaf as BillLeaf;
  const displayName = profile?.full_name || user.user_metadata?.full_name || user.email || "User";
  const canVoid = typedBook.owner_id === user.id || typedLeaf.issued_by === user.id;

  return (
    <AppShell
      title={`Bill ${typedLeaf.bill_number}`}
      subtitle={typedBook.title}
      backHref={`/books/${typedBook.id}`}
      userName={displayName}
      userEmail={profile?.email || user.email || ""}
    >
      <ReceiptCard book={typedBook} leaf={typedLeaf} />

      {typedLeaf.status === "VOID" && (
        <div className="no-print mt-3 p-3.5 rounded-2xl bg-red-50 border border-red-200">
          <div className="text-xs font-bold text-red-700">Receipt Voided</div>
          <p className="text-xs text-red-800 mt-0.5">
            Reason: {typedLeaf.void_reason || "Cancelled"}
            {typedLeaf.voided_at ? ` • ${formatDateTime(typedLeaf.voided_at)}` : ""}
          </p>
        </div>
      )}

      <ReceiptActions book={typedBook} leaf={typedLeaf} canVoid={canVoid} />
    </AppShell>
  );
}
