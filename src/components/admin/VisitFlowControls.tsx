'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { completeVisit, skipVisit, type VisitActionState } from '@/lib/actions/visits';

function Submit({ label, variant = 'amber' }: { label: string; variant?: 'amber' | 'danger' }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" variant={variant} fullWidth disabled={pending}>
      {pending ? 'Saving…' : label}
    </Button>
  );
}

/**
 * The end of the truck flow: a note (typed, dictated, or tapped from a chip),
 * then Done — which fires the report — or Skip, which sends the client nothing.
 */
export function VisitFlowControls({
  visitId,
  defaultNote,
  quickNotes,
  done,
}: {
  visitId: string;
  defaultNote: string;
  quickNotes: string[];
  done: boolean;
}) {
  const [note, setNote] = useState(defaultNote);
  const [completeState, completeAction] = useActionState<VisitActionState, FormData>(completeVisit, { ok: false });
  const [skipState, skipAction] = useActionState<VisitActionState, FormData>(skipVisit, { ok: false });

  if (completeState.message) {
    return (
      <p className="rounded-card border-2 border-amber bg-amber-lt p-5 font-sans text-lg font-bold text-navy" role="status">
        {completeState.message}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <form action={completeAction} className="space-y-4">
        <input type="hidden" name="visitId" value={visitId} />

        <div>
          <Label htmlFor={`note-${visitId}`} hint="This is what the client reads. Plain words.">
            What did you do?
          </Label>
          <Textarea
            id={`note-${visitId}`}
            name="client_visible_note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-2"
          />
        </div>

        {/* Quick picks — faster than typing with cold hands. */}
        <div className="flex flex-wrap gap-2">
          {quickNotes.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setNote((current) => (current ? `${current} ${chip}` : chip))}
              className="min-h-[52px] rounded-card border-2 border-navy px-4 font-sans text-[17px] font-bold text-navy"
            >
              + {chip}
            </button>
          ))}
        </div>

        {!done ? <Submit label="Done — send the report" /> : null}
      </form>

      {done ? (
        <p className="rounded-card bg-amber-lt p-4 font-sans font-bold text-navy">
          This visit is already marked done.
        </p>
      ) : (
        <details className="rounded-card border-2 border-[#8a1f1f]">
          <summary className="cursor-pointer p-4 font-sans text-lg font-bold text-[#8a1f1f]">
            Couldn’t do this one
          </summary>
          <form action={skipAction} className="border-t border-line p-4">
            <input type="hidden" name="visitId" value={visitId} />
            <Label htmlFor={`skip-${visitId}`} hint="Required. The client gets nothing automatic — somebody rings them.">
              Why?
            </Label>
            <Textarea id={`skip-${visitId}`} name="skip_reason" className="mt-2" />
            {skipState.message ? (
              <p className="mt-3 font-sans font-bold text-[#8a1f1f]" role="alert">
                {skipState.message}
              </p>
            ) : null}
            <div className="mt-4">
              <Submit label="Mark skipped" variant="danger" />
            </div>
          </form>
        </details>
      )}
    </div>
  );
}
