"use client";

import { useDictionary } from "#dictionary";
import { resetSchema } from "@/lib/validation/auth";
import { resetPasswordAction } from "@/server/auth-actions";
import { AuthForm } from "./auth-form";
import { FormField } from "./form-field";

export function ResetForm({ token }: { token: string }) {
  const { auth } = useDictionary();
  return (
    <AuthForm
      schema={resetSchema}
      action={resetPasswordAction}
      next="/"
      submitLabel={auth.resetSubmit}
      pendingLabel={auth.resetting}
    >
      {({ errors }) => (
        <>
          <input type="hidden" name="token" value={token} />
          <FormField
            name="password"
            label={auth.newPassword}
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
