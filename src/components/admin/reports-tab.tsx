import { useDictionary } from "#dictionary";
import Link from "next/link";
import { ProfileLink } from "@/components/game/creator-link";
import { ActionButton } from "@/components/ui/action-button";
import { Pagination } from "@/components/ui/pagination";
import { Plate } from "@/components/ui/plate";
import { timeAgo } from "@/lib/dates";
import { excerpt } from "@/lib/excerpt";
import { getDictionary } from "@/lib/i18n";
import { type AdminView, adminUrl } from "@/lib/validation/report";
import { dismissReportsAction, setHiddenAction } from "@/server/admin-actions";
import { getHiddenItems, getOpenReports, type ModeratedItem } from "@/server/moderation";

function Item({ item }: { item: ModeratedItem }) {
  const { admin } = useDictionary();
  const isMain = item.type === "GAME" || item.type === "PROPOSAL";
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-2">
        <span className="font-semibold text-lab-ink">{admin.targets[item.type]}</span>
        {!isMain && <span className="text-muted">{admin.in}</span>}
        <Link href={item.url} className="link font-semibold">
          {item.title}
        </Link>
        <span className="text-muted">{admin.by}</span>
        <ProfileLink author={item.author} />
      </p>
      <p className="mt-1 max-w-prose [overflow-wrap:anywhere]">
        {item.body ? excerpt(item.body, 400) : <span className="text-muted">{admin.noText}</span>}
      </p>
    </>
  );
}

export async function ReportsTab({ view }: { view: AdminView }) {
  const { admin, report: text, locale } = await getDictionary();
  const { groups, page, pages } = await getOpenReports(view.page);
  if (groups.length === 0) return <p className="text-muted">{admin.emptyReports}</p>;
  return (
    <>
      <ul className="grid gap-5">
        {groups.map(({ target, item, reports }) => (
          <li key={`${target.type}-${target.id}`}>
            <Plate className="grid gap-x-10 gap-y-5 p-6 md:grid-cols-[1fr_auto] md:items-start">
              <div className="min-w-0">
                {item ? <Item item={item} /> : <p className="text-muted">{admin.gone}</p>}
                <ul className="mt-4 grid gap-2 border-l-2 border-line pl-4">
                  {reports.map((report) => (
                    <li key={report.id} className="[overflow-wrap:anywhere]">
                      <span className="font-semibold">{text.reasons[report.reason]}</span>
                      {report.details && <>. {report.details}</>}
                      <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                        <ProfileLink author={report.reporter} />
                        {timeAgo(report.createdAt, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-3 md:flex-col md:items-stretch">
                {item && !item.isHidden && (
                  <ActionButton className="btn btn-lab" action={setHiddenAction.bind(null, target, true)}>
                    {admin.hideAndClose}
                  </ActionButton>
                )}
                {item?.isHidden && <p className="text-muted">{admin.alreadyHidden}</p>}
                <ActionButton className="btn" action={dismissReportsAction.bind(null, target)}>
                  {admin.dismiss}
                </ActionButton>
              </div>
            </Plate>
          </li>
        ))}
      </ul>
      <Pagination page={page} pages={pages} href={(target) => adminUrl({ ...view, page: target })} />
    </>
  );
}

export async function HiddenTab({ view }: { view: AdminView }) {
  const { admin } = await getDictionary();
  const { items, page, pages } = await getHiddenItems(view.page);
  if (items.length === 0) return <p className="text-muted">{admin.emptyHidden}</p>;
  return (
    <>
      <p className="mb-4 text-muted">{admin.hiddenIntro}</p>
      <ul className="divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li
            key={`${item.type}-${item.id}`}
            className="grid gap-x-10 gap-y-3 py-5 md:grid-cols-[1fr_auto] md:items-center"
          >
            <div className="min-w-0">
              <Item item={item} />
            </div>
            <div>
              <ActionButton
                className="btn"
                action={setHiddenAction.bind(null, { type: item.type, id: item.id }, false)}
              >
                {admin.show}
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
      <Pagination page={page} pages={pages} href={(target) => adminUrl({ ...view, page: target })} />
    </>
  );
}
