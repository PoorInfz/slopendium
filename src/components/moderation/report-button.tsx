"use client";

import { Flag } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { useDictionary } from "#dictionary";
import { TextArea } from "@/components/submit/fields";
import { useAction } from "@/components/ui/action-button";
import { REPORT_REASONS } from "@/lib/catalog";
import { format } from "@/lib/format";
import { MAX_REPORT_DETAILS, type Target } from "@/lib/validation/report";
import { reportAction } from "@/server/report-actions";

type ReportButtonProps = {
  target: Target;
  // What's being reported, for people who can't see the context.
  title: string;
  className?: string;
  // When signed out, the button leads to the sign-in page.
  loginHref?: string | null;
};

const openModal = (dialog: HTMLDialogElement | null) => dialog?.showModal();

function ReportDialog({ target, onClose }: { target: Target; onClose: () => void }) {
  const { report, submit } = useDictionary();
  const headingId = useId();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [isSent, setIsSent] = useState(false);
  const { run, pending, alert } = useAction();
  return (
    <dialog
      ref={openModal}
      onClose={onClose}
      aria-labelledby={headingId}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl border border-line bg-raised p-6 text-left text-base text-ink backdrop:bg-black/70"
    >
      <h2 id={headingId} className="text-2xl">
        {isSent ? report.sent : report.title}
      </h2>
      {isSent ? (
        <form method="dialog" className="mt-6 flex justify-end">
          <button type="submit" className="btn">
            {report.close}
          </button>
        </form>
      ) : (
        <form
          className="mt-2 grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              const result = await reportAction(target, reason, details);
              if (result.ok) setIsSent(true);
              return result;
            });
          }}
        >
          <p className="text-muted">{report.intro}</p>
          <fieldset className="grid gap-2">
            <legend className="sr-only">{report.title}</legend>
            {REPORT_REASONS.map((value) => (
              <label key={value} className="key">
                <input
                  type="radio"
                  name="reason"
                  value={value}
                  required
                  checked={reason === value}
                  onChange={() => setReason(value)}
                  className="sr-only"
                />
                <span aria-hidden className="led" />
                {report.reasons[value]}
              </label>
            ))}
          </fieldset>
          <TextArea
            label={report.details}
            optional={reason !== "OTHER"}
            rows={3}
            value={details}
            maxLength={MAX_REPORT_DETAILS}
            onChange={setDetails}
            hint={report.detailsHint}
          />
          <div role="alert">{alert}</div>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={(event) => event.currentTarget.closest("dialog")?.close()} className="btn">
              {submit.cancel}
            </button>
            <button type="submit" disabled={pending} className="btn btn-lab">
              {report.send}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

export function ReportButton({ target, title, className = "", loginHref }: ReportButtonProps) {
  const { report } = useDictionary();
  const [isOpen, setIsOpen] = useState(false);
  const trigger = {
    "aria-label": format(report.label, { title }),
    className: `inline-flex items-center gap-1.5 py-1 text-muted hover:text-ink hover:underline ${className}`,
    children: (
      <>
        <Flag aria-hidden size={14} />
        {report.action}
      </>
    ),
  };
  if (loginHref) return <Link href={loginHref} {...trigger} />;
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} {...trigger} />
      {/* It only exists while open: a long thread would have dozens. */}
      {isOpen && <ReportDialog target={target} onClose={() => setIsOpen(false)} />}
    </>
  );
}
