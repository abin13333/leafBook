import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
import type { BillBook, BillLeaf, BookMember } from "@/lib/types";
import { BookWorkspace } from "./BookWorkspace";

export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .single();

  const { data: book } = await supabase
    .from("bill_books")
    .select("*")
    .eq("id", id)
    .single();

  if (!book) notFound();

  const [{ data: leavesData }, { data: membersData }] = await Promise.all([
    supabase
      .from("bill_leaves")
      .select("*, profiles:issued_by(id, full_name, email)")
      .eq("book_id", id)
      .order("sequence_number", { ascending: false }),
    supabase
      .from("book_members")
      .select("*, profiles:user_id(id, full_name, email)")
      .eq("book_id", id)
      .eq("status", "ACTIVE"),
  ]);

  const typedBook = book as BillBook;
  const displayName = profile?.full_name || user.user_metadata?.full_name || user.email || "User";

  return (
    <AppShell
      title={typedBook.title}
      subtitle={`${typedBook.used_leaves} / ${typedBook.total_leaves} leaves • ${typedBook.purpose}`}
      backHref="/"
      userName={displayName}
      userEmail={profile?.email || user.email || ""}
    >
      <BookWorkspace
        userId={user.id}
        book={typedBook}
        leaves={(leavesData as BillLeaf[]) || []}
        members={(membersData as BookMember[]) || []}
      />
    </AppShell>
  );
}
