import { useDictionary } from "#dictionary";
import Link from "next/link";

export function LoginHint({ returnTo, children }: { returnTo: string; children: string }) {
  const { nav } = useDictionary();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p>{children}</p>
      <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="btn btn-play">
        {nav.login}
      </Link>
    </div>
  );
}
