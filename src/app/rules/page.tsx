import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getLegalPage } from "@/lib/legal";

export async function generateMetadata(): Promise<Metadata> {
  const { title, intro } = await getLegalPage("rules");
  return { title, description: intro, alternates: { canonical: "/rules" } };
}

export default function RulesPage() {
  return <LegalPage name="rules" />;
}
