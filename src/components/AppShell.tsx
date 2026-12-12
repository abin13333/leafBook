"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, BookOpen, LayoutGrid, PlusCircle, LogOut, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AppShellProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  userName?: string;
  userEmail?: string;
  showBottomNav?: boolean;
  activeNav?: "books" | "templates";
  onJoinedBook?: (bookId: string) => void;
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  backHref,
  userName = "User",
  userEmail = "",
  showBottomNav = false,
  activeNav = "books",
  onJoinedBook,
  children,
}: AppShellProps) {
  const router = useRouter();
  const [showJoin, setShowJoin] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [joinErr, setJoinErr] = useState("");
  const [joining, setJoining] = useState(false);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setJoining(true);
    setJoinErr("");
    const supabase = createClient();
    const { data, error } = await supabase.rpc("join_book_by_code", {
      p_invite_code: inviteCode.trim(),
    });
    setJoining(false);
    if (error || !data) {
      setJoinErr(error?.message || "Invalid invite code");
      return;
    }
    setShowJoin(false);
    setInviteCode("");
    if (onJoinedBook) {
      onJoinedBook(data.id);
    } else {
      router.push(`/books/${data.id}`);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex items-center gap-2.5">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Go back"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-800 shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[15px] text-slate-900 truncate">{title}</div>
          {subtitle && <div className="text-xs text-slate-500 truncate">{subtitle}</div>}
        </div>
        <button
          type="button"
          onClick={() => setShowJoin(true)}
          className="px-3 py-1.5 rounded-full text-xs font-semibold border border-blue-600 bg-blue-50 text-blue-600 flex items-center gap-1"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Join
        </button>
        <button
          type="button"
          onClick={() => setShowAccount(true)}
          className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0"
          title="Account"
        >
          {userName.trim().charAt(0).toUpperCase()}
        </button>
      </header>

      <main className={`flex-1 p-4 ${showBottomNav ? "pb-24" : "pb-8"}`}>{children}</main>

      {showBottomNav && (
        <nav className="no-print fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] bg-white/95 backdrop-blur border-t border-slate-200 flex px-2 py-2 z-20">
          <Link
            href="/"
            className={`flex-1 flex flex-col items-center gap-1 py-1 text-[11px] font-semibold ${
              activeNav === "books" ? "text-blue-600" : "text-slate-500"
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span>My Books</span>
          </Link>
          <Link
            href="/?tab=templates"
            className={`flex-1 flex flex-col items-center gap-1 py-1 text-[11px] font-semibold ${
              activeNav === "templates" ? "text-blue-600" : "text-slate-500"
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span>Templates</span>
          </Link>
          <Link
            href="/books/new"
            className="flex-1 flex flex-col items-center gap-1 py-1 text-[11px] font-semibold text-slate-500 hover:text-blue-600"
          >
            <PlusCircle className="w-5 h-5" />
            <span>New Book</span>
          </Link>
        </nav>
      )}

      {showJoin && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-50 flex items-end justify-center"
          onClick={() => setShowJoin(false)}
        >
          <div
            className="w-full max-w-[460px] bg-white rounded-t-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base mb-1">Join a Shared Bill Book</h3>
            <p className="text-xs text-slate-500 mb-3">
              Enter the 6-character invite code shared by the book owner.
            </p>
            <form onSubmit={handleJoin} className="space-y-3">
              <input
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="e.g. MCYM26"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl font-bold tracking-widest uppercase text-center text-base outline-none focus:border-blue-600"
                required
              />
              {joinErr && <p className="text-xs text-red-600 font-medium">{joinErr}</p>}
              <button
                type="submit"
                disabled={joining}
                className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm disabled:opacity-60"
              >
                {joining ? "Joining..." : "Join Book as Collector"}
              </button>
            </form>
          </div>
        </div>
      )}

      {showAccount && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-50 flex items-end justify-center"
          onClick={() => setShowAccount(false)}
        >
          <div
            className="w-full max-w-[460px] bg-white rounded-t-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base">{userName}</h3>
            {userEmail && <p className="text-xs text-slate-500 mb-4">{userEmail}</p>}
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-3 rounded-xl bg-red-50 text-red-600 border border-red-200 font-bold text-sm flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </>
  );
}
