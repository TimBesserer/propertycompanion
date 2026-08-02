import { Row, Column, Section, Text, Link } from '@react-email/components';
import { EmailShell, emailStyles as s } from '@/lib/email/components/EmailShell';
import { formatCents } from '@/lib/money';

export type ReceiptProps = {
  firstName: string;
  periodLabel: string;
  address: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  method: 'card' | 'etransfer';
  portalUrl: string;
};

export function Receipt(props: ReceiptProps) {
  return (
    <EmailShell preview={`Paid — ${props.periodLabel}. Thank you.`}>
      <Text style={s.h1}>Paid — {props.periodLabel}. Thank you.</Text>

      <Text style={s.p}>
        {props.firstName}, that’s {props.periodLabel} settled for {props.address}. Nothing else is owing, and nothing
        is ever charged ahead.
      </Text>

      <Section style={s.card}>
        <Row>
          <Column>
            <Text style={{ ...s.p, margin: '0 0 6px' }}>Membership</Text>
          </Column>
          <Column align="right">
            <Text style={{ ...s.p, margin: '0 0 6px' }}>{formatCents(props.subtotalCents)}</Text>
          </Column>
        </Row>
        <Row>
          <Column>
            <Text style={{ ...s.p, margin: '0 0 6px' }}>HST (13%)</Text>
          </Column>
          <Column align="right">
            <Text style={{ ...s.p, margin: '0 0 6px' }}>{formatCents(props.taxCents)}</Text>
          </Column>
        </Row>
        <Row>
          <Column>
            <Text style={{ ...s.p, margin: 0, fontWeight: 700 }}>Total paid</Text>
          </Column>
          <Column align="right">
            <Text style={{ ...s.p, margin: 0, fontWeight: 700 }}>{formatCents(props.totalCents)}</Text>
          </Column>
        </Row>
      </Section>

      <Text style={s.p}>
        Paid by {props.method === 'card' ? 'card' : 'e-transfer'}. Your full history is in your portal.
      </Text>

      <Section style={{ margin: '20px 0' }}>
        <Link href={props.portalUrl} style={s.button}>
          See your billing
        </Link>
      </Section>
    </EmailShell>
  );
}

export function receiptText(props: ReceiptProps): string {
  return [
    `Paid — ${props.periodLabel}. Thank you.`,
    '',
    `${props.periodLabel} is settled for ${props.address}.`,
    '',
    `Membership:  ${formatCents(props.subtotalCents)}`,
    `HST (13%):   ${formatCents(props.taxCents)}`,
    `Total paid:  ${formatCents(props.totalCents)}`,
    '',
    `Paid by ${props.method === 'card' ? 'card' : 'e-transfer'}.`,
    props.portalUrl,
  ].join('\n');
}
