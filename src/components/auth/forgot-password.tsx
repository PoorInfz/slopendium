import { getDictionary } from "@/lib/i18n";
import { getAdminContacts } from "@/server/moderation";

// La web no envía correos: el enlace para elegir otra contraseña lo da quien administra.
export async function ForgotPassword() {
  const { auth } = await getDictionary();
  const contacts = await getAdminContacts();
  return (
    <details className="mt-5">
      <summary className="link inline-block cursor-pointer py-1">{auth.forgot}</summary>
      <p className="mt-2 text-muted">{contacts.length > 0 ? auth.forgotContact : auth.forgotHelp}</p>
      {contacts.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-5">
          {contacts.map(({ xHandle }) => (
            <li key={xHandle}>
              <a
                href={`https://x.com/${xHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="link inline-block py-1 font-semibold"
              >
                @{xHandle}
              </a>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
