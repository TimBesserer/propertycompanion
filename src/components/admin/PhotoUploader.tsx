'use client';

import { useRef, useState, useTransition } from 'react';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { uploadVisitPhotos } from '@/lib/actions/photos';
import type { PhotoKind } from '@/types/domain';

const KINDS: { value: PhotoKind; label: string }[] = [
  { value: 'after', label: 'After' },
  { value: 'before', label: 'Before' },
  { value: 'general', label: 'General' },
];

/**
 * Camera-first: `capture="environment"` opens the back camera straight away on
 * a phone, and `multiple` still allows picking from the roll. Big buttons,
 * clear pending state — this gets used with half a glove on.
 */
export function PhotoUploader({ visitId }: { visitId: string }) {
  const [kind, setKind] = useState<PhotoKind>('after');
  const [status, setStatus] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function onFilesChosen(form: HTMLFormElement, count: number) {
    setPendingCount(count);
    setStatus(null);
    const data = new FormData(form);
    data.set('kind', kind);
    startTransition(async () => {
      const result = await uploadVisitPhotos(data);
      setPendingCount(0);
      form.reset();
      if (result.ok && !result.message) {
        setStatus(`${result.uploaded} photo${result.uploaded === 1 ? '' : 's'} added.`);
      } else if (result.ok) {
        setStatus(`${result.uploaded} added. ${result.message}`);
      } else {
        setStatus(result.message ?? 'That didn’t go up. Try again — nothing was lost.');
      }
    });
  }

  return (
    <div className="rounded-card border-2 border-amber bg-white p-5">
      <p className="font-sans text-xl font-bold text-navy">Add photos</p>

      <fieldset className="mt-3">
        <legend className="font-sans text-[17px] text-slate">These are…</legend>
        <div className="mt-2 flex gap-2">
          {KINDS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setKind(option.value)}
              aria-pressed={kind === option.value}
              className={
                kind === option.value
                  ? 'min-h-[52px] rounded-card bg-navy px-5 font-sans font-bold text-white'
                  : 'min-h-[52px] rounded-card border-2 border-line px-5 font-sans font-bold text-navy'
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <form ref={formRef} className="mt-4 space-y-4">
        <input type="hidden" name="visitId" value={visitId} />

        <div>
          <Label htmlFor={`caption-${visitId}`} hint="Optional — applies to everything in this batch.">
            Caption
          </Label>
          <Input id={`caption-${visitId}`} name="caption" className="mt-2" />
        </div>

        <div>
          <label
            htmlFor={`photos-${visitId}`}
            className="flex min-h-[72px] cursor-pointer items-center justify-center rounded-card bg-amber-deep px-6 font-sans text-xl font-bold text-white"
          >
            {isPending ? `Uploading ${pendingCount}…` : 'Take or choose photos'}
          </label>
          <input
            id={`photos-${visitId}`}
            name="photos"
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="sr-only"
            disabled={isPending}
            onChange={(e) => {
              const count = e.target.files?.length ?? 0;
              if (count > 0 && formRef.current) onFilesChosen(formRef.current, count);
            }}
          />
        </div>
      </form>

      {isPending ? (
        <p className="mt-3 font-sans font-bold text-navy" role="status">
          Uploading {pendingCount} photo{pendingCount === 1 ? '' : 's'} — hold on, this can be slow out here. Don’t
          close the page.
        </p>
      ) : null}

      {status && !isPending ? (
        <p className="mt-3 font-sans font-bold text-navy" role="status">
          {status}
        </p>
      ) : null}

      <p className="mt-3 text-slate">
        Photos are resized and the location data is stripped before they’re stored. Only this member and the family
        they’ve invited can see them.
      </p>
    </div>
  );
}
