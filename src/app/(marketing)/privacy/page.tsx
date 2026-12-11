import type { Metadata } from 'next';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'What Property Companion collects about you and your property, why, who we share it with, and how to see, correct or delete it.',
  alternates: { canonical: '/privacy' },
};

const EFFECTIVE = 'December 11, 2026';

const SERVICE_PROVIDERS = [
  { name: 'Vercel', why: 'runs this website' },
  { name: 'Supabase', why: 'stores our client records and visit photos, in a private, locked-down database' },
  { name: 'Resend', why: 'sends our emails, including your photo reports' },
  { name: 'Twilio', why: 'sends our text messages' },
  { name: 'Cloudflare', why: 'handles our domain and forwards email sent to us' },
  { name: 'Stripe', why: 'takes card payments, if you choose to pay by card' },
  {
    name: 'Meta (Facebook and Instagram)',
    why: 'if you send us your details through one of our Facebook or Instagram forms',
  },
];

export default function PrivacyPage() {
  return (
    <div className="py-12">
      <div className="container-pc max-w-3xl">
        <h1 className="text-4xl">Privacy</h1>
        <p className="mt-5 text-lg">
          We look after your property, and that means we know things about you: where you live, when you’re away, and
          how to get inside. We keep that to ourselves. This page says what we collect, why, and what you can ask us to
          do with it.
        </p>
        <p className="mt-3 text-slate">In effect from {EFFECTIVE}.</p>

        <section className="mt-10">
          <h2 className="text-2xl">What we collect</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Your name, phone number, email and the property’s address.</li>
            <li>When you’ll be away, and who else in the family should get the reports, if you tell us.</li>
            <li>
              Notes about the property: how to get in, where the propane tank is, which heating or propane company you
              use, and anything you want us to watch for.
            </li>
            <li>Your key or lockbox code, if you give us one.</li>
            <li>Photos we take at your property, and notes from each visit.</li>
            <li>What you’ve paid and when. We don’t keep card numbers; our card processor does.</li>
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl">Why we collect it</h2>
          <p className="mt-3">
            To quote the job, do the visits, send you and your family the photo reports, call you if something is
            wrong, and bill you. We don’t sell your information, we don’t use it for anyone else’s advertising, and we
            don’t send you marketing you didn’t ask for.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl">Keys, codes and photos</h2>
          <p className="mt-3">
            Keys are labelled with a code, not your name or address, and kept locked up. Only the people who do your
            visits can get at them or at your lockbox code. When you stop the service, we give your key back.
          </p>
          <p className="mt-3">
            Visit photos are stored privately. Nobody can find them by searching or by guessing a web address. They go
            to you and to the family members you name, and to nobody else. We never post photos of your property
            anywhere without asking you first.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl">Who we share it with</h2>
          <p className="mt-3">
            We use a few companies to run the business. They handle your information only to do that job for us:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            {SERVICE_PROVIDERS.map((p) => (
              <li key={p.name}>
                <span className="font-sans font-bold">{p.name}</span> {p.why}.
              </li>
            ))}
          </ul>
          <p className="mt-3">
            Some of these companies store information outside Canada, including in the United States, where it can be
            subject to that country’s laws. If something goes wrong at the house and you’ve asked us to, we also give
            your heating or propane company what they need to do the work. We share information with anyone else only
            if the law requires it.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl">How long we keep it</h2>
          <p className="mt-3">
            If you ask about our services and don’t become a client, we delete your details after a year. While you’re
            a client we keep your records and photos. After you leave, we keep billing records for as long as tax law
            requires, and delete the rest, photos included, within two years.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl">What you can ask us to do</h2>
          <p className="mt-3">
            You can ask to see what we hold about you, correct it, or delete it, and you can change who in the family
            gets the reports at any time. Call <PhoneLink /> or email{' '}
            <a href={`mailto:${BUSINESS.email}`} className="font-sans font-bold underline underline-offset-4">
              {BUSINESS.email}
            </a>
            . We answer within 30 days, usually much sooner.
          </p>
          <p className="mt-3">
            If you’re not happy with how we’ve handled it, you can contact the Office of the Privacy Commissioner of
            Canada.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl">Changes</h2>
          <p className="mt-3">
            If we change this page in a way that matters, we’ll tell our clients by email before it takes effect.
          </p>
        </section>
      </div>
    </div>
  );
}
