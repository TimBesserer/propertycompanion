import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { tierPriceLabel } from '@/components/marketing/TierCards';
import { ADD_ONS, COPY, NEVER_OFFERED, PILOT, SIZE_BANDS, TIERS } from '@/lib/constants';
import { formatCentsShort, formatMonthly, formatWithTaxSuffix, breakdown, formatCents } from '@/lib/money';

export const metadata: Metadata = {
  title: 'Memberships & prices',
  description:
    'Seasons, Seasons+ and Cottage Watch, in full: what each membership includes, what it costs plus HST, the member add-ons, and what we honestly don’t do. Billed monthly, never a season ahead.',
  alternates: { canonical: '/memberships' },
};

export default function MembershipsPage() {
  const seasons = TIERS[0];
  const example = breakdown(seasons.monthlyCents);

  return (
    <div className="py-12">
      <div className="container-pc">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl">Memberships</h1>
          <p className="mt-5 text-lg">
            Three memberships, September through March. Every price is per month, <strong>plus HST</strong>, and you pay
            after the work — {COPY.monthlyLine.toLowerCase()}
          </p>
        </header>

        {/* Full tier detail */}
        <div className="mt-12 space-y-10">
          {TIERS.map((tier) => (
            <section key={tier.id} className="rounded-card border border-line bg-white p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="text-3xl">{tier.name}</h2>
                  <p className="font-sans text-[17px] text-slate">{tier.tagline}</p>
                </div>
                <p className="font-sans text-2xl font-bold text-navy">
                  {tierPriceLabel(tier)}
                  <span className="block text-[16px] font-normal text-slate">{tier.priceNote}</span>
                </p>
              </div>

              <h3 className="mt-6 font-sans text-lg">What’s included</h3>
              <ul className="mt-3 space-y-3">
                {tier.detail.map((line) => (
                  <li key={line} className="relative pl-8">
                    <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
                      ✓
                    </span>
                    {line}
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <ButtonLink href={`/reserve?tier=${tier.id}`} variant={tier.highlight ? 'amber' : 'navy'}>
                  {tier.ctaLabel}
                </ButtonLink>
              </div>
            </section>
          ))}
        </div>

        {/* Lot size explained */}
        <section className="mt-12 rounded-card border border-line bg-white p-7">
          <h2 className="text-2xl">If your property is bigger than average</h2>
          <p className="mt-3 max-w-prose">{COPY.sizeBandFootnote}</p>
          <dl className="mt-5 max-w-prose space-y-4">
            {SIZE_BANDS.map((band) => (
              <div key={band.id}>
                <dt className="font-sans text-lg font-bold text-navy">
                  {band.label}
                  {band.adderCents === 0 ? ' — the published price' : ` — add ${formatMonthly(band.adderCents)}`}
                </dt>
                <dd>{band.definition}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 max-w-prose">
            We measure the lot from the satellite photo and drive past before we quote you, so the band is set once,
            before you join. After that your bill doesn’t move — same number every month, and never a change in the
            middle of a season.
          </p>
        </section>

        {/* HST explained */}
        <section className="mt-12 rounded-card border border-line bg-white p-7">
          <h2 className="text-2xl">About the HST</h2>
          <p className="mt-3">
            Prices are shown plus HST, the same way every trade in town quotes. Your invoice shows the three lines and
            nothing else — no fuel surcharge, no storm surcharge, no administration fee.
          </p>
          <dl className="mt-5 max-w-sm font-sans">
            <div className="flex justify-between border-b border-line py-2">
              <dt>{seasons.name} membership</dt>
              <dd>{formatCents(example.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between border-b border-line py-2">
              <dt>{example.taxLabel}</dt>
              <dd>{formatCents(example.taxCents)}</dd>
            </div>
            <div className="flex justify-between py-2 font-bold text-navy">
              <dt>Total each month</dt>
              <dd>{formatCents(example.totalCents)}</dd>
            </div>
          </dl>
        </section>

        {/* Add-ons */}
        <section className="mt-12">
          <h2 className="text-3xl">Member add-ons</h2>
          <p className="mt-3 max-w-prose">
            Members only, billed on the same monthly invoice as everything else. Ask for any of it on the phone or in the
            portal.
          </p>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            <li className="rounded-card border border-line bg-white p-6">
              <h3 className="font-sans text-xl">{ADD_ONS.handyman.label}</h3>
              <p className="mt-1 font-sans text-lg font-bold text-navy">
                {formatWithTaxSuffix(ADD_ONS.handyman.hourlyCents)} per hour
              </p>
              <p className="mt-2">{ADD_ONS.handyman.note}</p>
            </li>
            <li className="rounded-card border border-line bg-white p-6">
              <h3 className="font-sans text-xl">{ADD_ONS.junk.label}</h3>
              <ul className="mt-2 space-y-1">
                {ADD_ONS.junk.loads.map((load) => (
                  <li key={load.label} className="flex justify-between font-sans">
                    <span>{load.label}</span>
                    <span className="font-bold text-navy">{formatWithTaxSuffix(load.cents)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2">{ADD_ONS.junk.note}</p>
            </li>
            <li className="rounded-card border border-line bg-white p-6">
              <h3 className="font-sans text-xl">{ADD_ONS.christmas_lights.label}</h3>
              <p className="mt-1 font-sans text-lg font-bold text-navy">
                From {formatCentsShort(ADD_ONS.christmas_lights.fromCents)} + HST
              </p>
              <p className="mt-2">{ADD_ONS.christmas_lights.note}</p>
            </li>
            <li className="rounded-card border border-line bg-white p-6">
              <h3 className="font-sans text-xl">{ADD_ONS.gutter_guards.label}</h3>
              <p className="mt-2">{ADD_ONS.gutter_guards.note}</p>
            </li>
          </ul>
        </section>

        {/* Honest exclusions */}
        <section className="mt-12 rounded-card border-2 border-line bg-amber-lt p-7">
          <h2 className="text-2xl">What we don’t do</h2>
          <p className="mt-3 max-w-prose">
            We’d rather tell you now than have you find out in November.
          </p>
          <dl className="mt-5 space-y-4">
            {NEVER_OFFERED.map((item) => (
              <div key={item.what}>
                <dt className="font-sans text-lg font-bold text-navy">{item.what}</dt>
                <dd>{item.why}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Founding deal */}
        <section className="mt-12 rounded-card bg-navy p-8 text-white">
          <h2 className="text-2xl text-white">The founding member deal</h2>
          <p className="mt-3 max-w-prose text-white/95">
            We’re taking {PILOT.memberCap} memberships for the {PILOT.seasonLabel} season and no more. Join in the pilot
            and you keep your founding rate for the entire first year of the full service — even after prices go up for
            everyone else.
          </p>
          <p className="mt-3 max-w-prose text-white/95">
            Billed monthly, after the work. Cancel any time with a phone call or one button in your portal.{' '}
            <strong>Nobody ever pays a season ahead.</strong>
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ButtonLink href="/reserve" size="lg">
              Reserve a founding spot
            </ButtonLink>
            <span className="font-sans text-white">
              or call <PhoneLink className="text-white" />
            </span>
          </div>
        </section>

        <p className="mt-10 text-center text-slate">
          Prices shown: {TIERS.map((t) => `${t.name} ${tierPriceLabel(t)}`).join(' · ')}. Cottage Watch is quoted inside
          that range after we see the property. Add-on pricing is fixed —{' '}
          {formatMonthly(seasons.monthlyCents)} means exactly that, every month, with nothing hidden underneath it.
        </p>
      </div>
    </div>
  );
}
