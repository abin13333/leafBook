import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
import type { BillBook } from "@/lib/types";
import { NewBookForm } from "./NewBookForm";

export default async function NewBookPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; cloneFrom?: string }>;
}) {
  const { template, cloneFrom } = await searchParams;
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

  let sourceBook: BillBook | null = null;
  if (cloneFrom) {
    const { data } = await supabase
      .from("bill_books")
      .select("*")
      .eq("id", cloneFrom)
      .single();
    sourceBook = data || null;
  }

  const displayName = profile?.full_name || user.user_metadata?.full_name || user.email || "User";

  return (
    <AppShell
      title={sourceBook ? "Next Volume Book" : "Create Bill Book"}
      subtitle="Set constant header & signature"
      backHref="/"
      userName={displayName}
      userEmail={profile?.email || user.email || ""}
    >
      <NewBookForm
        userId={user.id}
        userName={displayName}
        initialTemplateId={template || "classic"}
        sourceBook={sourceBook}
      />
    </AppShell>
  );
}
