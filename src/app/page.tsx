import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { formatBillNumber, formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import type { BillBook } from "@/lib/types";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const activeNav = tab === "templates" ? "templates" : "books";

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

  const { data: booksData } = await supabase
    .from("bill_books")
    .select("*")
    .order("created_at", { ascending: false });

  const books: BillBook[] = booksData || [];
  const displayName = profile?.full_name || user.user_metadata?.full_name || user.email || "User";

  return (
    <AppShell
      title="LeafBook"
      subtitle={`Signed in as ${displayName}`}
      userName={displayName}
      userEmail={profile?.email || user.email || ""}
      showBottomNav
      activeNav={activeNav}
    >
      {activeNav === "templates" ? (
        <div>
          <h2 className="text-[15px] font-bold mb-1">Choose a Bill Template</h2>
          <p className="text-xs text-slate-500 mb-3">
            Pick a template to customize your organization header, Bill ID pattern, and signature.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {TEMPLATES.map((t) => (
              <Link
                key={t.id}
                href={`/books/new?template=${t.id}`}
                className="bg-white border-2 border-slate-200 rounded-2xl p-3 flex flex-col gap-2 hover:border-blue-600 transition"
              >
                <div
                  className="h-11 rounded-lg p-2 flex flex-col justify-between text-[10px] font-bold"
                  style={{ backgroundColor: t.headerBg, color: t.headerText }}
                >
                  <span>RECEIPT #001</span>
                  <span className="opacity-85">{t.defaultPurpose}</span>
                </div>
                <div>
                  <div className="text-[13px] font-bold">{t.name}</div>
                  <div className="text-[11px] text-slate-500">{t.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[15px] font-bold">My Bill Books ({books.length})</h2>
            <Link href="/books/new" className="text-xs font-semibold text-blue-600">
              + Create Book
            </Link>
          </div>

          {books.length === 0 ? (
            <div className="text-center py-8 px-4 bg-white border border-dashed border-slate-300 rounded-2xl">
              <p className="font-bold text-slate-900 text-sm mb-1">No bill books yet</p>
              <p className="text-xs text-slate-500 mb-4">
                Pick a template below or create your first 100-leaf bill book.
              </p>
              <Link
                href="/books/new"
                className="inline-block px-4 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
              >
                Create First Bill Book
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {books.map((book) => {
                const tpl = getTemplate(book.template_id);
                const isFull = book.used_leaves >= book.total_leaves;
                const isOwner = book.owner_id === user.id;
                const pct = Math.min(100, Math.round((book.used_leaves / book.total_leaves) * 100));

                return (
                  <Link
                    key={book.id}
                    href={`/books/${book.id}`}
                    className="block bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative overflow-hidden active:scale-[0.99] transition"
                  >
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1.5"
                      style={{ backgroundColor: tpl.accent }}
                    />
                    <div className="flex justify-between items-start gap-2 pl-1.5">
                      <div className="min-w-0">
                        <h3 className="font-bold text-base truncate">{book.title}</h3>
                        <p className="text-xs text-slate-500 truncate">
                          {book.org_name} • {book.purpose}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                          isFull
                            ? "bg-amber-50 text-amber-700"
                            : isOwner
                            ? "bg-blue-50 text-blue-600"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {isFull ? "Completed" : isOwner ? "Owner" : "Collector"}
                      </span>
                    </div>

                    <div className="flex justify-between items-baseline mt-3 mb-1.5 pl-1.5">
                      <span className="text-xs font-bold">
                        {book.used_leaves} / {book.total_leaves} leaves
                      </span>
                      <span className="text-sm font-extrabold text-emerald-600">
                        {formatMoney(book.total_collected, book.currency_code)}
                      </span>
                    </div>

                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden ml-1.5">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isFull ? "#d97706" : tpl.accent,
                        }}
                      />
                    </div>

                    <div className="flex justify-between items-center mt-2.5 pl-1.5 text-xs text-slate-500">
                      <span>
                        Next:{" "}
                        <strong className="text-slate-700">
                          {isFull ? "Book Full" : formatBillNumber(book.id_pattern, book.next_number)}
                        </strong>
                      </span>
                      <span>Tap to open →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between mt-6 mb-2.5">
            <h2 className="text-[15px] font-bold">Main Bill Templates</h2>
            <Link href="/?tab=templates" className="text-xs font-semibold text-blue-600">
              See all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {TEMPLATES.map((t) => (
              <Link
                key={t.id}
                href={`/books/new?template=${t.id}`}
                className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-col gap-2 hover:border-blue-600 transition"
              >
                <div
                  className="h-10 rounded-lg p-2 flex flex-col justify-between text-[10px] font-bold"
                  style={{ backgroundColor: t.headerBg, color: t.headerText }}
                >
                  <span>RECEIPT #001</span>
                  <span className="opacity-85">{t.defaultPurpose}</span>
                </div>
                <div className="text-xs font-bold">{t.name}</div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
