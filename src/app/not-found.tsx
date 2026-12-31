import { useDictionary } from "#dictionary";
import Link from "next/link";
import { MessagePage } from "@/components/layout/message-page";

export default function NotFound() {
  const { errors } = useDictionary();
  return (
    <MessagePage title={errors.notFoundTitle} body={errors.notFoundBody}>
      <Link href="/" className="btn btn-play">
        {errors.backHome}
      </Link>
    </MessagePage>
  );
}
