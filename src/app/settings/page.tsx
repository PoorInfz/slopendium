import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { accounts } from "@/db/schema";
import { enabledProviders } from "@/lib/auth/oauth";
import { requireUser } from "@/lib/auth/session";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { longDate } from "@/lib/dates";
import { queryError } from "@/lib/query-error";
import { Corners } from "@/components/brand/corners";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { PasswordForm } from "@/components/settings/password-form";
import { ProfileForm } from "@/components/profile/profile-form";
import { getPasswordHash } from "@/server/account-security";
import { logoutAllAction } from "@/server/auth-actions";
import { getProfile } from "@/server/profile-queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).settings.title };
}

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const { settings, auth, providers, userRole, locale } = await getDictionary();
  const user = await requireUser("/settings");
  const params = await searchParams;
  const enabled = enabledProviders();
  const linked = new Set(
    (await getDb().select({ provider: accounts.provider }).from(accounts).where(eq(accounts.userId, user.id))).map(
      (account) => account.provider,
    ),
  );
  const profile = await getProfile(user.username);
  if (!profile) notFound();
  const error = await queryError(params.error);
  const justLinked = enabled.find((provider) => provider === params.linked && linked.has(provider));
  const hasPassword = (await getPasswordHash(user.id)) !== null;
  const memberSince = longDate(user.createdAt, locale);

  return (
    <div className="mx-auto max-w-2xl px-4 pt-12 sm:px-6">
      <h1 className="heading text-5xl">{settings.title}</h1>
      {error && (
        <p role="alert" className="notice mt-6 notice-alert">
          {error}
        </p>
      )}
      {justLinked && (
        <p role="status" className="notice mt-6">
          {format(settings.linked, { provider: providers[justLinked] })}
        </p>
      )}

      {params.done === "password" && (
        <p role="status" className="notice mt-6">
          {settings.passwordSaved}
        </p>
      )}

      <section aria-labelledby="account" className="plate mt-8 p-7">
        <h2 id="account" className="text-3xl">
          {settings.profile}
        </h2>
        <dl className="mt-4 divide-y divide-line">
          {[
            [auth.username, user.username],
            [auth.email, user.email],
            [settings.role, userRole[user.role]],
            [settings.memberSince, memberSince],
          ].map(([term, value]) => (
            <div key={term} className="grid gap-x-6 py-3 sm:grid-cols-[12rem_1fr]">
              <dt className="text-muted">{term}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <Corners />
      </section>

      <section aria-labelledby="profile" className="plate mt-8 p-7">
        <h2 id="profile" className="text-3xl">
          {settings.public}
        </h2>
        <p className="mt-2 text-muted">{format(settings.publicIntro, { url: `/u/${user.username}` })}</p>
        <Link href={`/u/${user.username}`} className="link mt-1 mb-6 inline-block py-1 font-semibold">
          {settings.seeProfile}
        </Link>
        <ProfileForm profile={profile} />
        <Corners />
      </section>

      <section aria-labelledby="connections" className="plate mt-8 p-7">
        <h2 id="connections" className="text-3xl">
          {settings.connections}
        </h2>
        <p className="mt-2 text-muted">{enabled.length > 0 ? settings.connectionsIntro : settings.noProviders}</p>
        <ul className="mt-4 grid gap-3">
          {enabled.map((provider) => (
            <li key={provider} className="flex min-h-14 items-center justify-between gap-4 notice">
              <span className="font-semibold">{providers[provider]}</span>
              {linked.has(provider) ? (
                <span className="text-muted">{settings.connected}</span>
              ) : (
                <a href={`/api/auth/${provider}`} className="link font-semibold">
                  {format(settings.connect, { provider: providers[provider] })}
                </a>
              )}
            </li>
          ))}
        </ul>
        <Corners />
      </section>

      <section aria-labelledby="password-section" className="plate mt-8 p-7">
        <h2 id="password-section" className="text-3xl">
          {settings.passwordTitle}
        </h2>
        <p className="mt-2 mb-6 text-muted">{hasPassword ? settings.passwordIntro : settings.passwordIntroNew}</p>
        <PasswordForm hasPassword={hasPassword} />
        <Corners />
      </section>

      <section aria-labelledby="sessions" className="plate mt-8 p-7">
        <h2 id="sessions" className="text-3xl">
          {settings.sessions}
        </h2>
        <p className="mt-2 text-muted">{settings.sessionsIntro}</p>
        <form action={logoutAllAction} className="mt-4">
          <button type="submit" className="btn">
            {settings.logoutAll}
          </button>
        </form>
        <Corners />
      </section>

      <section aria-labelledby="delete-account" className="plate mt-8 p-7">
        <h2 id="delete-account" className="text-3xl">
          {settings.deleteTitle}
        </h2>
        <p className="mt-2 mb-6 text-muted">{settings.deleteIntro}</p>
        <DeleteAccountForm username={user.username} hasPassword={hasPassword} />
        <Corners />
      </section>
    </div>
  );
}
