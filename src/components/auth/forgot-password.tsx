import Link from "next/link";
import { getEnv } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { getAdminContacts } from "@/server/moderation";

// The site doesn't send email: an administrator hands out the link to choose a new
// password.
export async function ForgotPassword() {
  const { auth, footer } = await getDictionary();
  const { CONTACT_EMAIL, SITE_X } = getEnv();
  const canContact = Boolean(CONTACT_EMAIL ?? SITE_X) || (await getAdminContacts()).length > 0;
  return (
    <details className="mt-5">
      <summary className="link inline-block cursor-pointer py-1">{auth.forgot}</summary>
      <p className="mt-2 text-muted">{auth.forgotHelp}</p>
      {canContact && (
        <Link href="/contact" className="link mt-1 inline-block py-1 font-semibold">
          {footer.contact}
        </Link>
      )}
    </details>
  );
}
