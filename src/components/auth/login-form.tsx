"use client";

import { useDictionary } from "#dictionary";
import { loginSchema } from "@/lib/validation/auth";
import { loginAction } from "@/server/auth-actions";
import { AuthForm } from "./auth-form";
import { FormField } from "./form-field";

export function LoginForm({ next }: { next: string }) {
  const { auth } = useDictionary();
  return (
    <AuthForm
      schema={loginSchema}
      action={loginAction}
      next={next}
      submitLabel={auth.login}
      pendingLabel={auth.loggingIn}
    >
      {({ errors, values }) => (
        <>
          <FormField
            name="identifier"
            label={auth.identifier}
            autoComplete="username"
            error={errors.identifier}
            defaultValue={values.identifier}
          />
          <FormField
            name="password"
            label={auth.password}
            type="password"
            autoComplete="current-password"
            error={errors.password}
          />
        </>
      )}
    </AuthForm>
  );
}
