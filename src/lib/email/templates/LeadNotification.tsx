import { Link, Section, Text } from '@react-email/components';
import { EmailShell, emailStyles as s } from '@/lib/email/components/EmailShell';

export type LeadNotificationProps = {
  name: string;
  phone: string;
  email?: string | null;
  address: string;
  area?: string | null;
  serviceLabel: string;
  heardFrom?: string | null;
  notes?: string | null;
  adminUrl: string;
};

/** Formatted for a phone screen — the GM reads this standing in a driveway. */
export function LeadNotification(props: LeadNotificationProps) {
  return (
    <EmailShell preview={`New founding-spot request from ${props.name}`}>
      <Text style={s.h1}>New founding-spot request</Text>

      <Section style={s.card}>
        <Text style={s.strongLabel}>Name</Text>
        <Text style={s.value}>{props.name}</Text>

        <Text style={s.strongLabel}>Phone</Text>
        <Text style={s.value}>
          <Link href={`tel:${props.phone.replace(/[^\d+]/g, '')}`} style={{ color: '#16405f', fontWeight: 700 }}>
            {props.phone}
          </Link>{' '}
          — tap to call
        </Text>

        {props.email ? (
          <>
            <Text style={s.strongLabel}>Email</Text>
            <Text style={s.value}>
              <Link href={`mailto:${props.email}`} style={{ color: '#16405f' }}>
                {props.email}
              </Link>
            </Text>
          </>
        ) : null}

        <Text style={s.strongLabel}>Property</Text>
        <Text style={s.value}>
          {props.address}
          {props.area ? ` (${props.area})` : ''}
        </Text>

        <Text style={s.strongLabel}>Wants</Text>
        <Text style={s.value}>{props.serviceLabel}</Text>

        {props.heardFrom ? (
          <>
            <Text style={s.strongLabel}>Heard about us</Text>
            <Text style={s.value}>{props.heardFrom}</Text>
          </>
        ) : null}

        {props.notes ? (
          <>
            <Text style={s.strongLabel}>Notes</Text>
            <Text style={s.value}>{props.notes}</Text>
          </>
        ) : null}
      </Section>

      <Text style={s.p}>We promise a call back within a day — usually within the hour. Ring them.</Text>

      <Section style={{ margin: '20px 0' }}>
        <Link href={props.adminUrl} style={s.button}>
          Open the lead
        </Link>
      </Section>
    </EmailShell>
  );
}

export function leadNotificationText(props: LeadNotificationProps): string {
  return [
    'NEW FOUNDING-SPOT REQUEST',
    '',
    `Name:     ${props.name}`,
    `Phone:    ${props.phone}`,
    props.email ? `Email:    ${props.email}` : null,
    `Property: ${props.address}${props.area ? ` (${props.area})` : ''}`,
    `Wants:    ${props.serviceLabel}`,
    props.heardFrom ? `Heard:    ${props.heardFrom}` : null,
    props.notes ? `Notes:    ${props.notes}` : null,
    '',
    'Call them back today — we promise within a day, usually within the hour.',
    props.adminUrl,
  ]
    .filter(Boolean)
    .join('\n');
}
