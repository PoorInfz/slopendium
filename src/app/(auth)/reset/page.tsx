import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/auth/reset-form";
import { Plate } from "@/components/ui/plate";
import { getDictionary } from "@/lib/i18n";
import { isResetValid } from "@/server/account-security";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).auth.resetTitle, robots: { index: false } };
}

export default async function ResetPage({ searchParams }: PageProps<"/reset">) {
  const { auth } = await getDictionary();
  const { token } = await searchParams;
  const isValid = typeof token === "string" && (await isResetValid(token));

  return (
    <div className="mx-auto max-w-md px-4 pt-12 sm:px-6">
      <h1 className="heading text-5xl">{auth.resetTitle}</h1>
      <Plate className="mt-7 p-7">
        {isValid ? (
          <ResetForm token={token} />
        ) : (
          <>
            <p className="notice notice-alert">{auth.resetInvalid}</p>
            <Link href="/login" className="btn mt-5">
              {auth.login}
            </Link>
          </>
        )}
      </Plate>
    </div>
  );
}
