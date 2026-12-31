"use client";

import { useDictionary } from "#dictionary";
import { registerSchema } from "@/lib/validation/auth";
import { registerAction } from "@/server/auth-actions";
import { AuthForm } from "./auth-form";
import { FormField } from "./form-field";

export function RegisterForm({ next }: { next: string }) {
  const { auth } = useDictionary();
  return (
    <AuthForm
      schema={registerSchema}
      action={registerAction}
      next={next}
      submitLabel={auth.register}
      pendingLabel={auth.registering}
    >
      {({ errors, values }) => (
        <>
          <FormField
            name="username"
            label={auth.username}
            autoComplete="username"
            hint={auth.usernameHint}
            error={errors.username}
            defaultValue={values.username}
          />
          <FormField
            name="email"
            label={auth.email}
            type="email"
            autoComplete="email"
            error={errors.email}
            defaultValue={values.email}
          />
          <FormField
            name="password"
            label={auth.password}
            type="password"
            autoComplete="new-password"
            hint={auth.passwordHint}
            error={errors.password}
          />
        </>
      )}
    </AuthForm>
  );
}
