import type { NavItem } from "@/components/sidebar/nav-config";
import {
  NAV_ADMINISTRATION,
  NAV_CONTENT,
  NAV_MAIN,
  NAV_SECONDARY,
  NAV_WEBSITE,
} from "@/components/sidebar/nav-config";
import type { UserInfo as FullUserInfo } from "@/types/user.interface";

/** Only what access decisions need, so callers with a partial user can use it. */
type UserInfo = { role: string; access?: FullUserInfo["access"] };

/**
 * What a signed-in staff member may see in the dashboard, from the Role
 * assigned on Roles & Permissions. Mirrors colourrose-server's
 * src/app/utils/access.ts, which enforces the same rules on the API.
 *
 * Module ids are sidebar item ids; a role stores { moduleId: actions[] }.
 */
export type Access = {
  fullAccess: boolean;
  roleName: string | null;
  permissions: Record<string, string[]>;
};

/** Children inherit their parent's permission (Products covers All Products...). */
const ALL_ITEMS: NavItem[] = [NAV_MAIN, NAV_CONTENT, NAV_WEBSITE, NAV_ADMINISTRATION, NAV_SECONDARY].flat();
const PARENT_OF: Record<string, string> = Object.fromEntries(
  ALL_ITEMS.flatMap((item) => (item.children ?? []).map((child) => [child.id, item.id])),
);

/**
 * Permissions-based when the account has a role; otherwise (older staff
 * accounts with no role assigned) the sidebar falls back to account type,
 * exactly as before.
 */
export const usesPermissions = (user: UserInfo | null | undefined) =>
  Boolean(user?.access && !user.access.fullAccess && user.access.roleName);

export const hasFullAccess = (user: UserInfo | null | undefined) =>
  user?.access ? user.access.fullAccess : user?.role === "ADMIN";

export function canView(user: UserInfo | null | undefined, moduleId: string): boolean {
  if (!user) return false;
  if (hasFullAccess(user)) return true;
  if (!usesPermissions(user)) {
    const item = ALL_ITEMS.flatMap((i) => [i, ...(i.children ?? [])]).find((i) => i.id === moduleId);
    return Boolean(item?.roles.includes(user.role as NavItem["roles"][number]));
  }
  const perms = user.access!.permissions;
  const has = (id: string) => (perms[id]?.length ?? 0) > 0; // any action implies seeing it
  return has(moduleId) || (PARENT_OF[moduleId] ? has(PARENT_OF[moduleId]) : false);
}

/** The sidebar a user should see: items they can view, parents kept for visible children. */
export function filterNavForUser(items: NavItem[], user: UserInfo | null | undefined): NavItem[] {
  const out: NavItem[] = [];
  for (const item of items) {
    const children = item.children?.filter((child) => canView(user, child.id));
    if (canView(user, item.id)) {
      out.push({ ...item, children: item.children ? children : undefined });
    } else if (children && children.length > 0) {
      // Granted a child but not the parent: keep the group so the child has a home.
      out.push({ ...item, children });
    }
  }
  return out;
}

/** Dashboard pages that aren't sidebar items, and the module that owns them. */
const EXTRA_ROUTES: [prefix: string, moduleId: string][] = [
  ["/admin/update-product", "products"],
  ["/admin/add-admin", "users-access"],
  ["/admin/add-shop-manager", "users-access"],
  ["/admin/add-media-manager", "users-access"],
  ["/admin/add-customer-support", "users-access"],
];

/** Which module a dashboard URL belongs to, or null if it isn't a module page. */
export function moduleForPath(pathname: string): string | null {
  const extra = EXTRA_ROUTES.find(([p]) => pathname === p || pathname.startsWith(`${p}/`));
  if (extra) return extra[1];

  // Longest matching sidebar path wins; "/admin" itself is Sales Overview only.
  let best: { id: string; len: number } | null = null;
  for (const item of ALL_ITEMS.flatMap((i) => [i, ...(i.children ?? [])])) {
    if (!item.path) continue;
    const exactOnly = item.path === "/admin";
    const matches = exactOnly ? pathname === item.path : pathname === item.path || pathname.startsWith(`${item.path}/`);
    if (matches && (!best || item.path.length > best.len)) best = { id: item.id, len: item.path.length };
  }
  return best?.id ?? null;
}

/** First page in sidebar order this user may open: their landing page. */
export function firstAllowedPath(user: UserInfo | null | undefined): string | null {
  for (const item of filterNavForUser(ALL_ITEMS, user)) {
    if (item.path && canView(user, item.id) && !(item.children && item.children.length)) return item.path;
    for (const child of item.children ?? []) if (child.path) return child.path;
    if (item.path && canView(user, item.id)) return item.path;
  }
  return null;
}
