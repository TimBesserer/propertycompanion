import { Link, Section, Text } from '@react-email/components';
import { EmailShell, emailStyles as s } from '@/lib/email/components/EmailShell';

export type VisitReportProps = {
  /** 'client' gets "your place"; 'family' gets "{first name}'s place". */
  audience: 'client' | 'family';
  clientFirstName: string;
  headline: string;
  address: string;
  whenLabel: string;
  note: string;
  photoCount: number;
  visitUrl: string;
};

/**
 * No photo attachments and no embedded images — deliberately. The portal is
 * the record, the private signed URL is the point, and an email that hotlinks
 * a photo leaks it to every mail relay in between.
 */
export function VisitReport(props: VisitReportProps) {
  const opening =
    props.audience === 'family'
      ? `Here’s today’s report from ${props.clientFirstName}’s place.`
      : 'Here’s the report from today’s visit.';

  return (
    <EmailShell preview={`${props.headline} — ${props.address}`}>
      <Text style={s.p}>{opening}</Text>

      <Text style={s.h1}>
        {props.headline} at {props.address}
      </Text>

      <Section style={s.card}>
        <Text style={{ ...s.p, margin: '0 0 8px' }}>{props.whenLabel}</Text>
        <Text style={{ ...s.p, margin: 0 }}>{props.note}</Text>
      </Section>

      <Text style={s.p}>
        {props.photoCount === 1
          ? 'There’s a photo waiting for you.'
          : `There are ${props.photoCount} photos waiting for you.`}{' '}
        They’re kept private — the button below signs you in.
      </Text>

      <Section style={{ margin: '24px 0' }}>
        <Link href={props.visitUrl} style={s.button}>
          See the photos
        </Link>
      </Section>

      {props.audience === 'family' ? (
        <Text style={{ ...s.p, color: '#66727c', fontSize: '16px' }}>
          You’re seeing this because {props.clientFirstName} asked us to share their visit reports with you. You’ll
          never see anything about their billing.
        </Text>
      ) : null}
    </EmailShell>
  );
}

export function visitReportText(props: VisitReportProps): string {
  const opening =
    props.audience === 'family'
      ? `Here's today's report from ${props.clientFirstName}'s place.`
      : "Here's the report from today's visit.";

  return [
    opening,
    '',
    `${props.headline} at ${props.address}`,
    props.whenLabel,
    '',
    props.note,
    '',
    props.photoCount === 1 ? 'There is a photo waiting for you:' : `There are ${props.photoCount} photos waiting:`,
    props.visitUrl,
  ].join('\n');
}
