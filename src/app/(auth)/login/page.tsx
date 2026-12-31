import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPage } from "@/components/auth/auth-page";
import { ForgotPassword } from "@/components/auth/forgot-password";
import { LoginForm } from "@/components/auth/login-form";
import { safePath } from "@/lib/auth/safe-path";
import { getCurrentUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n";
import { queryError } from "@/lib/query-error";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).auth.loginTitle };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { auth } = await getDictionary();
  const params = await searchParams;
  const next = safePath(params.next);
  if (await getCurrentUser()) redirect(next);

  return (
    <AuthPage
      title={auth.loginTitle}
      next={next}
      error={await queryError(params.error)}
      notice={params.done === "deleted" ? auth.deleted : undefined}
      switchTo={{ question: auth.noAccount, label: auth.register, path: "/register" }}
    >
      <LoginForm next={next} />
      <ForgotPassword />
    </AuthPage>
  );
}
