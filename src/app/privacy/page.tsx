import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getLegalPage } from "@/lib/legal";

export async function generateMetadata(): Promise<Metadata> {
  const { title, intro } = await getLegalPage("privacy");
  return { title, description: intro, alternates: { canonical: "/privacy" } };
}

export default function PrivacyPage() {
  return <LegalPage name="privacy" />;
}
