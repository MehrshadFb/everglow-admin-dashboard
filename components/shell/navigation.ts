import type { IconName } from "@/components/ui/icon";

export type NavItem = { label: string; href: string; icon: IconName };
export type NavGroup = { label: string | null; items: NavItem[] };

/**
 * The sidebar, in its final order. Add a page here in the change that builds it, never before: a group with no pages
 * isn't shown, so nothing in the sidebar leads nowhere.
 */
export const navigation: NavGroup[] = [
  { label: null, items: [{ label: "Overview", href: "/", icon: "overview" }] },
  { label: "Review", items: [{ label: "Reports", href: "/reports", icon: "reports" }] },
  { label: "Manage", items: [] },
  { label: "Measure", items: [] },
  { label: "Record", items: [] },
  { label: "Work", items: [] },
];

/** A page inside a section, such as one report, keeps its section marked. */
export const isCurrent = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
