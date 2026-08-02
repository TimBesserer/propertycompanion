import { ButtonLink } from '@/components/ui/Button';
import { TIERS } from '@/lib/constants';
import { formatMonthly, formatMonthlyRange } from '@/lib/money';
import { cn } from '@/lib/cn';

/** Every price string comes from the shared formatter, so "+ HST" is never hand-typed. */
export function tierPriceLabel(tier: (typeof TIERS)[number]): string {
  return tier.monthlyCents === tier.monthlyMaxCents
    ? formatMonthly(tier.monthlyCents)
    : formatMonthlyRange(tier.monthlyCents, tier.monthlyMaxCents);
}

export function TierCards() {
  return (
    <ul className="grid gap-7 md:grid-cols-3">
      {TIERS.map((tier) => (
        <li
          key={tier.id}
          className={cn(
            'flex flex-col overflow-hidden rounded-card border bg-white',
            tier.highlight ? 'border-4 border-amber' : 'border-line',
          )}
        >
          <div className={cn('px-6 py-5 text-white', tier.highlight ? 'bg-amber-deep' : 'bg-navy')}>
            <h3 className="text-2xl text-white">{tier.name}</h3>
            {/* Full white, not white/90: on the amber card header the dimmed
                white lands at 4.44:1, just under AA. */}
            <p className="font-sans text-[16px] text-white">{tier.tagline}</p>
          </div>

          <p className="px-6 pt-5 font-sans text-2xl font-bold text-navy">
            {tierPriceLabel(tier)} <span className="block text-[16px] font-normal text-slate">{tier.priceNote}</span>
          </p>

          <ul className="flex-1 space-y-3 px-6 py-5">
            {tier.features.map((feature) => (
              <li key={feature} className="relative pl-8">
                <span aria-hidden="true" className="absolute left-0 font-sans font-bold text-amber">
                  ✓
                </span>
                {feature}
              </li>
            ))}
          </ul>

          <div className="px-6 pb-6">
            <ButtonLink href={`/reserve?tier=${tier.id}`} fullWidth variant={tier.highlight ? 'amber' : 'navy'}>
              {tier.ctaLabel}
            </ButtonLink>
          </div>
        </li>
      ))}
    </ul>
  );
}
