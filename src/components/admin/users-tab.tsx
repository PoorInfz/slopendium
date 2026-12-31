import { ProfileLink } from "@/components/game/creator-link";
import { Pagination } from "@/components/ui/pagination";
import { longDate } from "@/lib/dates";
import { getDictionary } from "@/lib/i18n";
import { type AdminView, adminUrl } from "@/lib/validation/report";
import { getAdminUsers } from "@/server/moderation";
import { AdminSearch } from "./admin-search";
import { ResetLinkButton } from "./reset-link-button";

export async function UsersTab({ view }: { view: AdminView }) {
  const { admin, userRole, locale } = await getDictionary();
  const { users, page, pages } = await getAdminUsers({ q: view.q, page: view.page });
  return (
    <>
      <AdminSearch view={view} label={admin.userSearch} />
      {users.length === 0 ? (
        <p className="text-muted">{admin.emptyUsers}</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {users.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
              <div className="min-w-0 flex-1 basis-60">
                <p className="flex flex-wrap items-center gap-x-4 text-lg font-semibold">
                  <ProfileLink author={user.username} />
                  {user.role !== "USER" && <span className="text-sm text-play-ink">{userRole[user.role]}</span>}
                </p>
                <p className="flex flex-wrap gap-x-4 text-sm text-muted">
                  <span className="break-all">{user.email}</span>
                  <span>{longDate(user.createdAt, locale)}</span>
                </p>
              </div>
              {user.role !== "ADMIN" && <ResetLinkButton user={user} />}
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} pages={pages} href={(target) => adminUrl({ ...view, page: target })} />
    </>
  );
}
