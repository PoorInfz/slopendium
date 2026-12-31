"use client";

import { useDictionary } from "#dictionary";
import { AuthForm } from "@/components/auth/auth-form";
import { FormField } from "@/components/auth/form-field";
import { passwordSchema } from "@/lib/validation/auth";
import { changePasswordAction } from "@/server/auth-actions";

// Quien entró con un proveedor no tiene contraseña que confirmar: aquí la crea.
export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const { auth, settings } = useDictionary();
  return (
    <AuthForm
      schema={passwordSchema}
      action={changePasswordAction}
      next="/settings"
      submitLabel={hasPassword ? settings.changePassword : settings.createPassword}
      pendingLabel={auth.resetting}
    >
      {({ errors }) => (
        <>
          {hasPassword && (
            <FormField
              name="current"
              label={settings.currentPassword}
              type="password"
              autoComplete="current-password"
              error={errors.current}
            />
          )}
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
