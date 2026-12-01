"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2Icon, ShieldOffIcon } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { canView, firstAllowedPath, hasFullAccess, moduleForPath } from "@/lib/access";

/**
 * Lets a staff member see only the dashboard pages their Role allows.
 *
 * Shop and media managers used to land on Sales Overview (or a placeholder
 * page) whatever their role granted. Now an off-limits page sends them to
 * the first page they may open, in sidebar order. The API enforces the same
 * rules, so this is about where people land, not the only line of defence.
 */
export function AccessGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const moduleId = moduleForPath(pathname);
  const full = hasFullAccess(user);
  // Pages that aren't a module (e.g. a page not in the sidebar) are open to
  // full-access accounts only.
  const allowed = !!user && (full || (moduleId ? canView(user, moduleId) : false));
  const fallback = user && !allowed ? firstAllowedPath(user) : null;

  useEffect(() => {
    if (!loading && user && !allowed && fallback && fallback !== pathname) {
      router.replace(fallback);
    }
  }, [loading, user, allowed, fallback, pathname, router]);

  if (loading || (user && !allowed && fallback)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <Loader2Icon className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (!user) return <>{children}</>; // proxy.ts already sends signed-out visitors to /login

  if (!allowed) {
    // Signed in, but the role grants nothing in the dashboard at all.
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <ShieldOffIcon className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">No pages assigned yet</h1>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Your role{user.access?.roleName ? ` (${user.access.roleName})` : ""} doesn&apos;t give access to any
          dashboard page. Ask an administrator to grant permissions on Roles &amp; Permissions.
        </p>
        <Link href="/my-profile" className="mt-5 text-sm font-medium text-slate-900 underline underline-offset-4">
          Go to my profile
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
