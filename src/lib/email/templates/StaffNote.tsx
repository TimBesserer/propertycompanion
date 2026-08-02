import { Text } from '@react-email/components';
import { EmailShell, emailStyles as s } from '@/lib/email/components/EmailShell';

/**
 * Plain internal note to staff — cancellation requests, failed payments,
 * anything that needs a human to pick up the phone. Deliberately unstyled
 * beyond the shell: these are read, not admired.
 */
export function StaffNote({ heading, body }: { heading: string; body: string }) {
  return (
    <EmailShell preview={heading}>
      <Text style={s.h1}>{heading}</Text>
      {body.split('\n').map((line, i) => (
        <Text key={i} style={s.p}>
          {line || ' '}
        </Text>
      ))}
    </EmailShell>
  );
}
