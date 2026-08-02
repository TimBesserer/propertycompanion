import { Body, Container, Head, Hr, Html, Preview, Section, Text } from '@react-email/components';
import type { ReactNode } from 'react';
import { BUSINESS } from '@/lib/constants';

/**
 * Brand shell for every email we send. Big type, warm background, the phone
 * number at the bottom of every message — the same rules as the site.
 */
export function EmailShell({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={brand}>PROPERTY COMPANION</Text>
            <Text style={brandSub}>{BUSINESS.tagline}</Text>
          </Section>

          <Section style={content}>{children}</Section>

          <Hr style={hr} />
          <Section>
            <Text style={footer}>
              Rather talk to a person? Call or text {BUSINESS.phone}, {BUSINESS.hours}.
            </Text>
            <Text style={footerSmall}>
              {BUSINESS.name} · {BUSINESS.legalArea}
              <br />
              Insured · Police-checked · Billed monthly, never a season ahead
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: '#fdfcfa',
  fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
  fontSize: '18px',
  lineHeight: '1.6',
  color: '#22303c',
};

const container = { margin: '0 auto', padding: '24px', maxWidth: '600px' };

const header = { backgroundColor: '#16405f', borderRadius: '10px', padding: '20px 24px' };

const brand = {
  fontFamily: 'Helvetica, Arial, sans-serif',
  fontSize: '22px',
  fontWeight: 700 as const,
  color: '#ffffff',
  margin: '0',
  letterSpacing: '0.5px',
};

const brandSub = {
  fontFamily: 'Helvetica, Arial, sans-serif',
  fontSize: '14px',
  color: '#cfd9e2',
  margin: '4px 0 0',
};

const content = { padding: '8px 4px' };

const hr = { borderColor: '#d8dee3', margin: '24px 0 16px' };

const footer = {
  fontFamily: 'Helvetica, Arial, sans-serif',
  fontSize: '17px',
  fontWeight: 700 as const,
  color: '#16405f',
  margin: '0 0 8px',
};

const footerSmall = {
  fontFamily: 'Helvetica, Arial, sans-serif',
  fontSize: '13px',
  color: '#66727c',
  margin: '0',
};

/** Shared inline styles so every template looks like the same company. */
export const emailStyles = {
  h1: {
    fontFamily: 'Helvetica, Arial, sans-serif',
    fontSize: '24px',
    fontWeight: 700 as const,
    color: '#16405f',
    margin: '20px 0 12px',
  },
  p: { fontSize: '18px', lineHeight: '1.6', color: '#22303c', margin: '0 0 14px' },
  strongLabel: {
    fontFamily: 'Helvetica, Arial, sans-serif',
    fontSize: '14px',
    color: '#66727c',
    margin: '0',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  value: { fontSize: '19px', color: '#22303c', margin: '0 0 14px' },
  button: {
    display: 'inline-block',
    // Deep amber: white text on the brand amber is only 3.97:1.
    backgroundColor: '#9a621f',
    color: '#ffffff',
    fontFamily: 'Helvetica, Arial, sans-serif',
    fontSize: '19px',
    fontWeight: 700 as const,
    textDecoration: 'none',
    padding: '16px 32px',
    borderRadius: '10px',
  },
  card: {
    backgroundColor: '#faf3ea',
    border: '1px solid #d8dee3',
    borderRadius: '10px',
    padding: '16px 20px',
    margin: '0 0 16px',
  },
};
