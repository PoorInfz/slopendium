import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPage } from "@/components/auth/auth-page";
import { RegisterForm } from "@/components/auth/register-form";
import { safePath } from "@/lib/auth/safe-path";
import { getCurrentUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).auth.registerTitle };
}

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { auth } = await getDictionary();
  const next = safePath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);

  return (
    <AuthPage
      title={auth.registerTitle}
      next={next}
      switchTo={{ question: auth.haveAccount, label: auth.login, path: "/login" }}
    >
      <RegisterForm next={next} />
    </AuthPage>
  );
}
