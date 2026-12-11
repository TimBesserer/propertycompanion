import type { Metadata } from 'next';
import { FaqList } from '@/components/marketing/FaqList';
import { JsonLd } from '@/components/marketing/JsonLd';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { FAQS } from '@/lib/faq';
import { faqPageJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Questions people ask',
  description:
    'What we check inside, what happens if we find a problem, keys and lockboxes, how often your insurer wants a check, how billing works, what a lawn quote involves, and how to cancel. Plain answers about Property Watch and Lawn Care.',
  alternates: { canonical: '/faq' },
};

export default function FaqPage() {
  return (
    <div className="py-12">
      <JsonLd data={faqPageJsonLd(FAQS)} />
      <div className="container-pc">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl">Questions people ask</h1>
          <p className="mt-5 text-lg">
            If yours isn’t here, phone us. We’d rather answer it out loud than have you guess.
          </p>
        </header>

        <div className="mt-10">
          <FaqList items={FAQS} />
        </div>

        <section className="mx-auto mt-12 max-w-3xl rounded-card bg-amber-lt p-8 text-center">
          <h2 className="text-2xl">Still wondering about something?</h2>
          <p className="mt-3">Call or text. A person answers, 7am to 9pm, seven days.</p>
          <p className="mt-4 text-2xl">
            <PhoneLink />
          </p>
        </section>
      </div>
    </div>
  );
}
