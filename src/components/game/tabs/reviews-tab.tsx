import { Pagination } from "@/components/ui/pagination";
import { Plate } from "@/components/ui/plate";
import { LoginHint } from "@/components/community/login-hint";
import { ReviewForm } from "@/components/community/review-form";
import { ScoreMeter } from "@/components/community/score-meter";
import { formatScore } from "@/lib/dates";
import { getDictionary } from "@/lib/i18n";
import { gameUrl, REVIEW_CRITERIA } from "@/lib/validation/community";
import { getReviews } from "@/server/community-queries";
import { ReviewItem } from "../review-item";
import type { TabProps } from "./tab-props";

export async function ReviewsTab({ game, viewer, view }: TabProps) {
  const { reviews: text, locale } = await getDictionary();
  const { averages, reviews, mine, page, pages } = await getReviews(game.id, view.page, viewer?.id);

  const takePart = (
    <Plate className="p-7">
      {!viewer ? (
        <LoginHint returnTo={gameUrl(game.slug, view)}>{text.loginHint}</LoginHint>
      ) : viewer.id === game.authorId ? (
        <p>{text.ownGame}</p>
      ) : mine?.isHidden ? (
        <p>{text.hidden}</p>
      ) : (
        <ReviewForm
          // After publishing or deleting, the form is rebuilt from what was saved.
          key={mine?.updatedAt.getTime() ?? "new"}
          slug={game.slug}
          mine={mine && { ...mine, bodyMd: mine.bodyMd ?? "" }}
        />
      )}
    </Plate>
  );

  return (
    <div className="grid gap-10">
      {game.ratingsCount > 0 && (
        <Plate className="grid gap-x-12 gap-y-6 p-7 md:grid-cols-[auto_1fr] md:items-center">
          <div className="screen px-7 py-5 text-center">
            <p className="font-mono text-6xl leading-none font-bold">{formatScore(game.avgRating, locale, 1)}</p>
            <p className="mt-2 mb-3 font-mono text-sm">{text.average}</p>
            <ScoreMeter score={game.avgRating} />
          </div>
          <dl className="grid gap-3">
            {REVIEW_CRITERIA.map((criterion) => (
              <div key={criterion} className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <dt className="w-36">{text.criteria[criterion]}</dt>
                <dd>
                  <ScoreMeter score={averages?.[criterion] ?? null} size="lg" />
                </dd>
              </div>
            ))}
          </dl>
        </Plate>
      )}

      {viewer && takePart}

      {reviews.length === 0 ? (
        <p className="text-muted">{text.empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {reviews.map((review) => (
            <ReviewItem key={review.id} review={review} canReport={viewer !== null && viewer.id !== review.userId} />
          ))}
        </ul>
      )}
      <Pagination page={page} pages={pages} href={(target) => gameUrl(game.slug, { ...view, page: target })} />
      {/* Without an account, what others say comes first. */}
      {!viewer && takePart}
    </div>
  );
}
