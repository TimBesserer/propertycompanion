import { Link, Section, Text } from '@react-email/components';
import { EmailShell, emailStyles as s } from '@/lib/email/components/EmailShell';

export type FamilyInviteProps = {
  clientName: string;
  address: string;
  loginUrl: string;
};

export function FamilyInvite({ clientName, address, loginUrl }: FamilyInviteProps) {
  return (
    <EmailShell preview={`${clientName} wants you to see the visit reports for ${address}`}>
      <Text style={s.h1}>{clientName} wants you to see the visit reports for {address}</Text>

      <Text style={s.p}>
        We look after the lawn, leaves and snow at {address}. After every visit we take photos — driveway cleared, walk
        salted, eavestroughs done — and {clientName} has asked us to share them with you.
      </Text>

      <Text style={s.p}>
        Sign in with this email address and you’ll see every visit and every photo for that property. There’s no
        password to remember; we email you a link each time.
      </Text>

      <Section style={{ margin: '24px 0' }}>
        <Link href={loginUrl} style={s.button}>
          See the visit reports
        </Link>
      </Section>

      <Section style={s.card}>
        <Text style={{ ...s.p, margin: 0 }}>
          <strong>You’ll see:</strong> when we came, what we did, and the photos.
          <br />
          <strong>You won’t see:</strong> anything about billing. That stays between us and {clientName}.
        </Text>
      </Section>

      <Text style={s.p}>
        If you’d rather not get these, ignore this email — or tell us and we’ll take you off.
      </Text>
    </EmailShell>
  );
}

export function familyInviteText({ clientName, address, loginUrl }: FamilyInviteProps): string {
  return [
    `${clientName} wants you to see the visit reports for ${address}.`,
    '',
    `We look after the lawn, leaves and snow at ${address}. After every visit we take photos, and ${clientName} has asked us to share them with you.`,
    '',
    'Sign in with this email address — no password, we email you a link each time:',
    loginUrl,
    '',
    'You will see when we came, what we did, and the photos.',
    `You will not see anything about billing. That stays between us and ${clientName}.`,
  ].join('\n');
}
