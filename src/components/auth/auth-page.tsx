import { useDictionary } from "#dictionary";
import Link from "next/link";
import type { ReactNode } from "react";
import { Plate } from "@/components/ui/plate";
import { enabledProviders } from "@/lib/auth/oauth";
import { format } from "@/lib/format";

type AuthPageProps = {
  title: string;
  next: string;
  error?: string;
  notice?: string;
  switchTo: { question: string; label: string; path: "/login" | "/register" };
  children: ReactNode;
};

export function AuthPage({ title, next, error, notice, switchTo, children }: AuthPageProps) {
  const { auth, providers, footer } = useDictionary();
  const enabled = enabledProviders();
  const query = `?next=${encodeURIComponent(next)}`;

  return (
    <div className="mx-auto max-w-md px-4 pt-12 sm:px-6">
      <h1 className="heading text-5xl">{title}</h1>
      <p className="mt-3 text-muted">
        {switchTo.question}{" "}
        <Link href={`${switchTo.path}${query}`} className="link font-semibold text-ink">
          {switchTo.label}
        </Link>
      </p>
      {error && (
        <p role="alert" className="notice mt-6 notice-alert">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="notice mt-6">
          {notice}
        </p>
      )}
      <Plate className="mt-7 p-7">
        {children}
        {enabled.length > 0 && (
          <>
            <p className="my-6 flex items-center gap-4 text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
              {auth.or}
            </p>
            <div className="grid gap-3">
              {enabled.map((provider) => (
                <a key={provider} href={`/api/auth/${provider}${query}`} className="btn">
                  {format(auth.continueWith, { provider: providers[provider] })}
                </a>
              ))}
            </div>
          </>
        )}
      </Plate>
      {(switchTo.path === "/login" || enabled.length > 0) && (
        <p className="mt-5 text-sm text-muted">
          {auth.accept.split(/\{(rules|privacy)\}/).map((part) =>
            part === "rules" || part === "privacy" ? (
              <Link key={part} href={`/${part}`} className="link font-semibold text-ink">
                {footer[part]}
              </Link>
            ) : (
              part
            ),
          )}
        </p>
      )}
    </div>
  );
}
