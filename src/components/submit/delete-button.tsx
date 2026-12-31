"use client";

import { useRef } from "react";
import { useDictionary } from "#dictionary";

type DeleteButtonProps = { label: string; title: string; body: string; action: () => Promise<void> };

export function DeleteButton({ label, title, body, action }: DeleteButtonProps) {
  const { submit } = useDictionary();
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className="btn text-alert">
        {label}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="borrar-titulo"
        className="m-auto max-w-md rounded-2xl border border-line bg-raised p-6 text-ink backdrop:bg-black/70"
      >
        <h2 id="borrar-titulo" className="text-2xl">
          {title}
        </h2>
        <p className="mt-3 text-muted">{body}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <form method="dialog">
            <button type="submit" className="btn">
              {submit.cancel}
            </button>
          </form>
          <form action={action}>
            <button type="submit" className="btn border-alert text-alert">
              {submit.deleteConfirm}
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
