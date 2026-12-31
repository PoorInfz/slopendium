"use client";

import { useActionState } from "react";
import { FormField } from "@/components/auth/form-field";
import { useDictionary } from "#dictionary";
import { PROFILE_NETWORKS, type SocialLinks } from "@/lib/catalog";
import { format } from "@/lib/format";
import { MAX_BIO, type ProfileInput } from "@/lib/validation/profile";
import { type ProfileState, saveProfileAction } from "@/server/profile-actions";

type ProfileFormProps = { profile: { bio: string | null; xHandle: string | null; socialLinks: SocialLinks } };

export function ProfileForm({ profile }: ProfileFormProps) {
  const { settings, network } = useDictionary();
  const links = Object.fromEntries(PROFILE_NETWORKS.map((name) => [name, profile.socialLinks[name] ?? ""]));
  const initial: ProfileState = {
    values: { ...links, bio: profile.bio ?? "", xHandle: profile.xHandle ?? "" } as ProfileInput,
  };
  const [{ values, fieldErrors, message, saved }, action, pending] = useActionState(saveProfileAction, initial);
  return (
    <form action={action} className="grid gap-6">
      <FormField
        name="xHandle"
        label={settings.xHandle}
        autoComplete="off"
        hint={settings.xHint}
        error={fieldErrors?.xHandle}
        defaultValue={/^\w+$/.test(values.xHandle) ? `@${values.xHandle}` : values.xHandle}
      />
      <FormField
        name="bio"
        label={settings.bio}
        autoComplete="off"
        rows={3}
        maxLength={MAX_BIO}
        hint={format(settings.bioHint, { max: MAX_BIO })}
        error={fieldErrors?.bio}
        defaultValue={values.bio}
      />
      <fieldset>
        <legend className="mb-3 font-display text-xl font-bold">{settings.links}</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          {PROFILE_NETWORKS.map((name) => (
            <FormField
              key={name}
              name={name}
              label={network[name]}
              type="url"
              autoComplete="off"
              placeholder="https://"
              error={fieldErrors?.[name]}
              defaultValue={values[name]}
            />
          ))}
        </div>
      </fieldset>
      <div role="alert">{message && <p className="notice notice-alert">{message}</p>}</div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="btn btn-play">
          {settings.save}
        </button>
        <span role="status">{saved && settings.saved}</span>
      </div>
    </form>
  );
}
