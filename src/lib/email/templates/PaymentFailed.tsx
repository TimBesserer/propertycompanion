import { Link, Section, Text } from '@react-email/components';
import { EmailShell, emailStyles as s } from '@/lib/email/components/EmailShell';
import { BUSINESS } from '@/lib/constants';
import { formatCents } from '@/lib/money';

export type PaymentFailedProps = {
  firstName: string;
  periodLabel: string;
  totalCents: number;
  updateUrl: string;
  etransferEmail: string;
};

/**
 * Warm, not threatening. A declined card is almost always an expiry date, and
 * nobody's service stops over it — that decision is a phone call, never code.
 */
export function PaymentFailed(props: PaymentFailedProps) {
  return (
    <EmailShell preview="Your card didn’t go through — no rush">
      <Text style={s.h1}>Your card didn’t go through</Text>

      <Text style={s.p}>
        {props.firstName}, the payment for {props.periodLabel} ({formatCents(props.totalCents)}) didn’t go through.
        Nine times out of ten it’s an expiry date. <strong>Nothing changes about your service</strong> — we’ll be there
        for the next storm either way.
      </Text>

      <Section style={{ margin: '20px 0' }}>
        <Link href={props.updateUrl} style={s.button}>
          Update the card
        </Link>
      </Section>

      <Section style={s.card}>
        <Text style={{ ...s.p, margin: 0 }}>
          Rather not? Send an e-transfer to <strong>{props.etransferEmail}</strong>, or call us at{' '}
          <strong>{BUSINESS.phone}</strong> and we’ll take it over the phone. Any of the three is fine.
        </Text>
      </Section>

      <Text style={s.p}>No rush, and no hard feelings. We’ll not chase you about it.</Text>
    </EmailShell>
  );
}

export function paymentFailedText(props: PaymentFailedProps): string {
  return [
    'Your card didn’t go through',
    '',
    `The payment for ${props.periodLabel} (${formatCents(props.totalCents)}) didn’t go through. Nine times out of ten it’s an expiry date.`,
    'Nothing changes about your service.',
    '',
    'Update the card:',
    props.updateUrl,
    '',
    `Or send an e-transfer to ${props.etransferEmail}, or call ${BUSINESS.phone}. Any of the three is fine.`,
  ].join('\n');
}
