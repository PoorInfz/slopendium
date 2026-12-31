import { CategoryFilter } from "@/components/community/category-filter";
import { Composer } from "@/components/community/composer";
import { LoginHint } from "@/components/community/login-hint";
import { ThreadList } from "@/components/community/thread-list";
import { Pagination } from "@/components/ui/pagination";
import { Plate } from "@/components/ui/plate";
import { FEEDBACK_CATEGORIES } from "@/lib/catalog";
import { getDictionary } from "@/lib/i18n";
import { gameUrl } from "@/lib/validation/community";
import {
  deleteFeedbackAction,
  editFeedbackAction,
  postFeedbackAction,
  replyFeedbackAction,
  setFeedbackStatusAction,
  toggleHelpfulAction,
} from "@/server/community-actions";
import { getFeedback } from "@/server/community-queries";
import { canEditGame } from "@/server/game-queries";
import type { TabProps } from "./tab-props";

export async function FeedbackTab({ game, viewer, view }: TabProps) {
  const { feedback } = await getDictionary();
  const { threads, page, pages } = await getFeedback(game.id, view, viewer?.id);
  const canSetStatus = canEditGame(game, viewer);
  const categories = FEEDBACK_CATEGORIES.map((value) => ({ value, label: feedback.categories[value] }));
  const { slug } = game;

  return (
    <div className="grid gap-8">
      <Plate className="p-7">
        {viewer ? (
          <Composer
            title={feedback.new}
            hint={feedback.bodyHint}
            categories={categories}
            action={postFeedbackAction.bind(null, slug)}
          />
        ) : (
          <LoginHint returnTo={gameUrl(slug, view)}>{feedback.loginHint}</LoginHint>
        )}
      </Plate>
      <CategoryFilter
        options={categories}
        current={view.category}
        href={(value) =>
          gameUrl(slug, { tab: "feedback", category: FEEDBACK_CATEGORIES.find((code) => code === value) })
        }
      />
      {threads.length === 0 ? (
        <p className="text-muted">{view.category ? feedback.emptyCategory : feedback.empty}</p>
      ) : (
        <ThreadList
          threads={threads}
          viewer={viewer}
          ownerId={game.authorId}
          reportAs="FEEDBACK"
          actions={{
            reply: replyFeedbackAction.bind(null, slug),
            edit: editFeedbackAction.bind(null, slug),
            remove: deleteFeedbackAction.bind(null, slug),
            toggleHelpful: toggleHelpfulAction.bind(null, slug),
            setStatus: canSetStatus ? setFeedbackStatusAction.bind(null, slug) : undefined,
          }}
          tag={({ category }) => (
            <span className={`tag tag-${category.toLowerCase()}`}>{feedback.categories[category]}</span>
          )}
          status={({ status }) =>
            !canSetStatus &&
            status !== "OPEN" && (
              <span className="ml-auto flex items-center gap-2 text-sm font-semibold">
                <span aria-hidden className={`led ${status === "RESOLVED" ? "led-on" : "led-busy"}`} />
                {feedback.statuses[status]}
              </span>
            )
          }
        />
      )}
      <Pagination page={page} pages={pages} href={(target) => gameUrl(slug, { ...view, page: target })} />
    </div>
  );
}
