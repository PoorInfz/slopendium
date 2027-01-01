import { useDictionary } from "#dictionary";
import { ScoreMeter } from "@/components/community/score-meter";
import { ReportButton } from "@/components/moderation/report-button";
import { Markdown } from "@/components/ui/markdown";
import { timeAgo } from "@/lib/dates";
import { REVIEW_CRITERIA } from "@/lib/validation/community";
import type { Review } from "@/server/community-queries";
import { Signature } from "./creator-link";

export function ReviewItem({ review, canReport }: { review: Review; canReport: boolean }) {
  const { reviews, community, locale } = useDictionary();
  const isEdited = review.updatedAt.getTime() - review.createdAt.getTime() > 60_000;
  const details = REVIEW_CRITERIA.filter((criterion) => review[criterion] !== null);
  return (
    <li className="py-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <ScoreMeter score={review.scoreOverall} />
        <Signature handle={review.authorX} author={review.author} />
        <span className="text-sm text-muted">
          {timeAgo(review.updatedAt, locale)}
          {isEdited && ` (${community.edited})`}
        </span>
      </div>
      {review.bodyMd && (
        <div className="mt-3 max-w-prose">
          <Markdown>{review.bodyMd}</Markdown>
        </div>
      )}
      {details.length > 0 && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
          {details.map((criterion) => (
            <div key={criterion} className="flex gap-1.5">
              <dt>{reviews.criteria[criterion]}</dt>
              <dd className="font-mono text-ink">{review[criterion]}</dd>
            </div>
          ))}
        </dl>
      )}
      {canReport && (
        <div className="mt-2 text-sm">
          <ReportButton target={{ type: "REVIEW", id: review.id }} title={review.author} className="min-h-10" />
        </div>
      )}
    </li>
  );
}
