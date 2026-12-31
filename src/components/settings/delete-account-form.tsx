"use client";

import { useDictionary } from "#dictionary";
import { AuthForm } from "@/components/auth/auth-form";
import { FormField } from "@/components/auth/form-field";
import { format } from "@/lib/format";
import { deleteAccountSchema } from "@/lib/validation/auth";
import { deleteAccountAction } from "@/server/auth-actions";

export function DeleteAccountForm({ username, hasPassword }: { username: string; hasPassword: boolean }) {
  const { settings } = useDictionary();
  return (
    <AuthForm
      schema={deleteAccountSchema}
      action={deleteAccountAction}
      next="/"
      submitLabel={settings.deleteSubmit}
      pendingLabel={settings.deleting}
      submitClassName="btn text-alert"
    >
      {({ errors, values }) => (
        <>
          <FormField
            name="confirmation"
            label={format(settings.deleteConfirm, { username })}
            autoComplete="off"
            error={errors.confirmation}
            defaultValue={values.confirmation}
          />
          {hasPassword && (
            <FormField
              name="confirmation-password"
              label={settings.currentPassword}
              type="password"
              autoComplete="current-password"
              error={errors["confirmation-password"]}
            />
          )}
        </>
      )}
    </AuthForm>
  );
}
