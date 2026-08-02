'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';

export default function PortalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[portal]', error);
  }, [error]);

  return (
    <div className="rounded-card border-2 border-[#8a1f1f] bg-white p-8">
      <h1 className="text-3xl">Something went wrong at our end</h1>
      <p className="mt-4 text-lg">
        That’s ours to fix, not yours. Try again in a moment — and if it keeps happening, phone us and we’ll tell you
        anything the portal would have.
      </p>
      <div className="mt-6">
        <Button onClick={reset} variant="navy">
          Try again
        </Button>
      </div>
      <p className="mt-6 text-2xl">
        <PhoneLink showHours />
      </p>
    </div>
  );
}
