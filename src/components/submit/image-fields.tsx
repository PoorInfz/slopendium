"use client";

import { ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { useDictionary } from "#dictionary";
import { format } from "@/lib/format";
import { type ErrorKey } from "@/lib/i18n";
import { MAX_GALLERY } from "@/lib/validation/game";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, type UploadKind } from "@/lib/validation/upload";

const ACCEPT = IMAGE_TYPES.map((type) => type.mime).join(",");
type Fit = "cover" | "contain";

// Las imágenes se suben al elegirlas: así la vista previa enseña el resultado
// real, ya recortado y convertido a WebP.
function useUpload(kind: UploadKind) {
  const { errors } = useDictionary();
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function send(file: File, fit: Fit): Promise<string> {
    if (!IMAGE_TYPES.some((type) => type.mime === file.type)) throw new Error(errors.imageType);
    if (file.size > MAX_IMAGE_BYTES) throw new Error(errors.imageSize);
    const body = new FormData();
    body.set("file", file);
    body.set("kind", kind);
    body.set("fit", fit);
    const response = await fetch("/api/uploads", { method: "POST", body }).catch(() => null);
    const result = (await response?.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (!response?.ok || !result?.url) throw new Error(result?.error ?? errors.uploadFailed);
    return result.url;
  }

  // Avisa tras cada imagen, para conservar las que sí se han subido si una falla.
  async function upload(files: File[], fit: Fit, onUploaded: (url: string) => void) {
    setUploading(true);
    setProblem(null);
    try {
      for (const file of files) onUploaded(await send(file, fit));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : errors.uploadFailed);
    } finally {
      setUploading(false);
    }
  }

  return { upload, uploading, problem };
}

type PickerProps = {
  label: string;
  busy: boolean;
  multiple?: boolean;
  describedBy: string;
  invalid?: boolean;
  onPick: (files: File[]) => void;
};

function FilePicker({ label, busy, multiple, describedBy, invalid, onPick }: PickerProps) {
  const { fields } = useDictionary().submit;
  return (
    <label className="btn cursor-pointer has-disabled:cursor-progress has-disabled:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink">
      <ImagePlus aria-hidden size={18} />
      <span aria-live="polite">{busy ? fields.uploading : label}</span>
      <input
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        disabled={busy}
        aria-describedby={describedBy}
        aria-invalid={invalid ? true : undefined}
        className="sr-only"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Permite volver a elegir el mismo archivo.
          event.target.value = "";
          if (files.length > 0) onPick(files);
        }}
      />
    </label>
  );
}

function Problem({ id, text }: { id: string; text: string | null | undefined }) {
  return (
    <p id={id} role="alert" className="mt-1.5 font-semibold text-alert empty:hidden">
      {text}
    </p>
  );
}

type ThumbnailProps = { value: string; onChange: (url: string) => void; error?: ErrorKey };

export function ThumbnailField({ value, onChange, error }: ThumbnailProps) {
  const { submit, errors } = useDictionary();
  const { fields } = submit;
  const { upload, uploading, problem } = useUpload("thumbnail");
  const [fit, setFit] = useState<Fit>("cover");
  const lastFile = useRef<File | null>(null);
  const id = useId();

  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{fields.thumbnail}</legend>
      {value && (
        <Image
          src={value}
          alt=""
          width={1280}
          height={720}
          sizes="24rem"
          className="mb-3 aspect-video w-full max-w-96 rounded-lg"
        />
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <FilePicker
          label={value ? fields.changeImage : fields.chooseImage}
          busy={uploading}
          invalid={Boolean(error)}
          describedBy={`${id}-ayuda ${id}-error`}
          onPick={([file]) => {
            if (!file) return;
            lastFile.current = file;
            void upload([file], fit, onChange);
          }}
        />
        <div role="radiogroup" aria-label={fields.fit} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span aria-hidden className="text-muted">
            {fields.fit}:
          </span>
          {(["cover", "contain"] as const).map((option) => (
            <label key={option} className="flex min-h-9 items-center gap-2">
              <input
                type="radio"
                name={`${id}-fit`}
                checked={fit === option}
                disabled={uploading}
                className="size-4 accent-ink"
                onChange={() => {
                  setFit(option);
                  if (lastFile.current) void upload([lastFile.current], option, onChange);
                }}
              />
              {fields[option]}
            </label>
          ))}
        </div>
      </div>
      <p id={`${id}-ayuda`} className="mt-1.5 text-sm text-muted">
        {fields.thumbnailHint}
      </p>
      <Problem id={`${id}-error`} text={problem ?? (error && errors[error])} />
    </fieldset>
  );
}

type GalleryProps = { values: string[]; onChange: (update: (urls: string[]) => string[]) => void; error?: ErrorKey };

export function GalleryField({ values, onChange, error }: GalleryProps) {
  const { submit, errors } = useDictionary();
  const { fields } = submit;
  const { upload, uploading, problem } = useUpload("gallery");
  const id = useId();

  return (
    <fieldset>
      <legend className="mb-1.5">
        <span className="font-semibold">{fields.gallery}</span>
        <span className="ml-2 text-sm text-muted">{submit.optional}</span>
      </legend>
      {values.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {values.map((url, index) => (
            <li key={url} className="relative">
              <Image
                src={url}
                alt=""
                width={640}
                height={360}
                sizes="12rem"
                className="aspect-video w-full rounded-lg border border-line object-cover"
              />
              <button
                type="button"
                aria-label={format(fields.removeImage, { number: index + 1 })}
                onClick={() => onChange((urls) => urls.filter((other) => other !== url))}
                className="absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-lg bg-[#121114] text-[#f5f3ee]"
              >
                <X aria-hidden size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {values.length < MAX_GALLERY && (
        <FilePicker
          label={fields.addImages}
          busy={uploading}
          multiple
          describedBy={`${id}-ayuda ${id}-error`}
          onPick={(files) =>
            void upload(files.slice(0, MAX_GALLERY - values.length), "cover", (url) =>
              onChange((urls) => [...urls, url]),
            )
          }
        />
      )}
      <p id={`${id}-ayuda`} className="mt-1.5 text-sm text-muted">
        {fields.galleryHint}
      </p>
      <Problem id={`${id}-error`} text={problem ?? (error && errors[error])} />
    </fieldset>
  );
}
