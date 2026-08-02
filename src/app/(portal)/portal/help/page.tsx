import type { Metadata } from 'next';
import { requireProfile } from '@/lib/auth';
import { FaqList } from '@/components/marketing/FaqList';
import { PhoneButton, PhoneLink } from '@/components/ui/PhoneLink';
import { FAQS } from '@/lib/faq';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = { title: 'Help', robots: { index: false } };

/** The questions members actually ask once they've joined. */
const MEMBER_QUESTIONS = [
  'When exactly do you come?',
  'Is the ridge at the end of the driveway really included?',
  'How does billing work?',
  'Is HST extra?',
  'How do I cancel?',
  'What happens if you miss a storm?',
  'Do I have to be home?',
  'My parents aren’t good with texts.',
];

export default async function HelpPage() {
  await requireProfile();
  const items = FAQS.filter((f) => MEMBER_QUESTIONS.includes(f.q));

  return (
    <div>
      <h1 className="text-3xl">Help</h1>

      <section className="mt-6 rounded-card border-2 border-amber bg-amber-lt p-8 text-center">
        <p className="font-sans text-xl">The fastest way to sort anything out</p>
        <p className="mt-3 text-4xl font-bold text-navy">
          <PhoneLink />
        </p>
        <p className="mt-2 text-slate">{BUSINESS.hours}</p>
        <div className="mt-6 flex justify-center">
          <PhoneButton />
        </div>
        <p className="mt-4">A person answers. If we’re on a driveway, we call you back the same day.</p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl">Questions members ask</h2>
        <div className="mt-5">
          <FaqList items={items} />
        </div>
      </section>

      <section className="mt-10 rounded-card border border-line bg-white p-6">
        <h2 className="text-2xl">Trouble signing in?</h2>
        <p className="mt-3">
          There’s no password to get wrong. We email you a link, it works for an hour, and it only works once. If a link
          has gone stale, ask for a fresh one — or just phone us and we’ll tell you whatever you were looking for.
        </p>
        <p className="mt-3">
          Email us any time at{' '}
          <a href={`mailto:${BUSINESS.email}`} className="font-sans font-bold underline underline-offset-4">
            {BUSINESS.email}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
