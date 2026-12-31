"use client";

import { useDictionary } from "#dictionary";
import { MessagePage } from "@/components/layout/message-page";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { errors } = useDictionary();
  return (
    <MessagePage title={errors.pageTitle} body={errors.pageBody}>
      <button type="button" onClick={() => retry()} className="btn btn-play">
        {errors.retry}
      </button>
    </MessagePage>
  );
}
