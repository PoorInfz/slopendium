import type { Metadata } from "next";
import { ProposalForm } from "@/components/lab/proposal-form";
import { requireUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n";
import type { ProposalInput } from "@/lib/validation/proposal";
import { getRemixableGames } from "@/server/proposal-queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).lab.formMeta };
}

const EMPTY: ProposalInput = {
  title: "",
  pitch: "",
  targetAudience: "",
  genre: [],
  aiFocus: [],
  status: "DRAFT",
  gddCoreLoopMd: "",
  gddMechanicsMd: "",
  gddVisualStyleMd: "",
  gddArchitectureMd: "",
  seedPromptsMd: "",
  repoUrl: "",
  prototypeUrl: "",
  boardUrl: "",
  discordUrl: "",
  remixOfGameId: "",
};

export default async function NewProposalPage({ searchParams }: PageProps<"/ai-lab/new">) {
  const { lab } = await getDictionary();
  const { remix } = await searchParams;
  const user = await requireUser(
    typeof remix === "string" ? `/ai-lab/new?remix=${encodeURIComponent(remix)}` : "/ai-lab/new",
  );
  const games = await getRemixableGames();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="heading text-5xl font-extrabold sm:text-6xl">{lab.formTitle}</h1>
      <p className="mt-4 mb-10 max-w-prose text-lg text-muted">{lab.formIntro}</p>
      <ProposalForm
        slug={null}
        initial={{ ...EMPTY, remixOfGameId: games.find(({ slug }) => slug === remix)?.id ?? "" }}
        games={games}
        author={user.username}
        authorX={user.xHandle}
        isReleased={false}
      />
    </div>
  );
}
