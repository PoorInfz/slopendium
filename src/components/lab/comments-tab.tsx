import { CategoryFilter } from "@/components/community/category-filter";
import { Composer } from "@/components/community/composer";
import { LoginHint } from "@/components/community/login-hint";
import { ThreadList } from "@/components/community/thread-list";
import { Pagination } from "@/components/ui/pagination";
import { Plate } from "@/components/ui/plate";
import type { CurrentUser } from "@/lib/auth/session";
import { PROPOSAL_COMMENT_CATEGORIES } from "@/lib/catalog";
import { getDictionary } from "@/lib/i18n";
import { proposalUrl, type ProposalView } from "@/lib/validation/proposal";
import {
  deleteCommentAction,
  editCommentAction,
  postCommentAction,
  replyCommentAction,
} from "@/server/proposal-actions";
import { getComments, type Proposal } from "@/server/proposal-queries";

type CommentsTabProps = { proposal: Proposal; viewer: CurrentUser | null; view: ProposalView };

export async function CommentsTab({ proposal, viewer, view }: CommentsTabProps) {
  const { proposal: text } = await getDictionary();
  const { slug } = proposal;
  const { threads, page, pages } = await getComments(proposal.id, view);
  const categories = PROPOSAL_COMMENT_CATEGORIES.map((value) => ({ value, label: text.commentCategories[value] }));

  return (
    <div className="grid gap-8">
      <Plate className="p-7">
        {viewer ? (
          <Composer
            title={text.commentNew}
            hint={text.commentHint}
            categories={categories}
            action={postCommentAction.bind(null, slug)}
          />
        ) : (
          <LoginHint returnTo={proposalUrl(slug, view)}>{text.commentLogin}</LoginHint>
        )}
      </Plate>
      <CategoryFilter
        options={categories}
        current={view.category}
        href={(value) =>
          proposalUrl(slug, { tab: "comments", category: PROPOSAL_COMMENT_CATEGORIES.find((code) => code === value) })
        }
      />
      {threads.length === 0 ? (
        <p className="text-muted">{view.category ? text.commentEmptyCategory : text.commentEmpty}</p>
      ) : (
        <ThreadList
          threads={threads}
          viewer={viewer}
          ownerId={proposal.authorId}
          reportAs="COMMENT"
          actions={{
            reply: replyCommentAction.bind(null, slug),
            edit: editCommentAction.bind(null, slug),
            remove: deleteCommentAction.bind(null, slug),
          }}
          tag={({ category }) => (
            <span className={`tag tag-${category.toLowerCase()}`}>{text.commentCategories[category]}</span>
          )}
        />
      )}
      <Pagination page={page} pages={pages} href={(target) => proposalUrl(slug, { ...view, page: target })} />
    </div>
  );
}
