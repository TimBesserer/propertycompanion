import { PhoneLink } from '@/components/ui/PhoneLink';

/** What a brand-new member sees the day they sign up, before the first visit. */
export function NoPropertyYet() {
  return (
    <div className="rounded-card border-2 border-amber bg-amber-lt p-8">
      <h1 className="text-3xl">Welcome — we’re getting you set up.</h1>
      <p className="mt-4 text-lg">
        Your property isn’t on our books yet. That usually means we’ve spoken but haven’t finished the paperwork, or
        you’ve signed in with a different email than the one we have.
      </p>
      <p className="mt-4 text-lg">Either way, one phone call sorts it out.</p>
      <p className="mt-5 text-2xl">
        <PhoneLink showHours />
      </p>
    </div>
  );
}
