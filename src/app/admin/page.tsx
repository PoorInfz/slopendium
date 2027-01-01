import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GamesTab } from "@/components/admin/games-tab";
import { HiddenTab, ReportsTab } from "@/components/admin/reports-tab";
import { UsersTab } from "@/components/admin/users-tab";
import { requireUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n";
import { ADMIN_TABS, adminUrl, parseAdminView } from "@/lib/validation/report";
import { getAdminTotals } from "@/server/moderation";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.title, robots: { index: false } };
}

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const { admin } = await getDictionary();
  const user = await requireUser("/admin");
  // For everyone else, the panel doesn't exist.
  if (user.role !== "ADMIN") notFound();
  const view = parseAdminView(await searchParams);
  const totals = await getAdminTotals();

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
      <h1 className="heading text-5xl font-extrabold">{admin.title}</h1>
      <nav aria-label={admin.tabsLabel} className="mt-9 mb-8 flex flex-wrap gap-2 sm:gap-3">
        {ADMIN_TABS.map((tab) => (
          <Link
            key={tab}
            href={adminUrl({ tab })}
            aria-current={view.tab === tab ? "page" : undefined}
            className="key key-tab"
          >
            <span aria-hidden className="led" />
            {admin.tabs[tab]}
            {totals[tab] > 0 && <span className="font-mono text-sm text-muted">{totals[tab]}</span>}
          </Link>
        ))}
      </nav>
      {view.tab === "reports" && <ReportsTab view={view} />}
      {view.tab === "pending" && <GamesTab view={view} pending />}
      {view.tab === "games" && <GamesTab view={view} pending={false} />}
      {view.tab === "hidden" && <HiddenTab view={view} />}
      {view.tab === "users" && <UsersTab view={view} />}
    </div>
  );
}
