import type { Metadata } from "next";
import { Plate } from "@/components/ui/plate";
import { XAccounts } from "@/components/x-accounts";
import { getEnv } from "@/lib/env";
import { getLegalTexts } from "@/lib/legal";
import { getAdminContacts } from "@/server/moderation";

export async function generateMetadata(): Promise<Metadata> {
  const { contact } = await getLegalTexts();
  return { title: contact.title, description: contact.intro, alternates: { canonical: "/contact" } };
}

export default async function ContactPage() {
  const { contact } = await getLegalTexts();
  const { CONTACT_EMAIL, SITE_X } = getEnv();
  const admins = await getAdminContacts();
  // Primero la cuenta de la web y después las de quienes la administran.
  const accounts = [
    ...(SITE_X ? [{ xHandle: SITE_X }] : []),
    ...admins.filter(({ xHandle }) => xHandle.toLowerCase() !== SITE_X?.toLowerCase()),
  ];
  return (
    <div className="mx-auto max-w-2xl px-4 pt-12 sm:px-6">
      <h1 className="heading text-5xl">{contact.title}</h1>
      <p className="mt-5 text-lg text-muted">{contact.intro}</p>
      <Plate className="mt-8 grid gap-6 p-7">
        {CONTACT_EMAIL && (
          <div>
            <h2 className="text-2xl">{contact.email}</h2>
            <a href={`mailto:${CONTACT_EMAIL}`} className="link mt-1 inline-block py-1 font-semibold break-all">
              {CONTACT_EMAIL}
            </a>
          </div>
        )}
        {accounts.length > 0 && (
          <div>
            <h2 className="text-2xl">{contact.x}</h2>
            <XAccounts accounts={accounts} />
          </div>
        )}
        {!CONTACT_EMAIL && accounts.length === 0 && <p>{contact.none}</p>}
      </Plate>
      <h2 className="mt-10 text-2xl">{contact.reportTitle}</h2>
      <p className="mt-2">{contact.report}</p>
      <h2 className="mt-8 text-2xl">{contact.passwordTitle}</h2>
      <p className="mt-2">{contact.password}</p>
    </div>
  );
}
