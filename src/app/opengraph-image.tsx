import { ImageResponse } from 'next/og';
import { BUSINESS, COPY } from '@/lib/constants';

export const alt = `${BUSINESS.name} — ${BUSINESS.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** The lockup on navy — the same house-with-a-lit-window as the favicon. */
export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(180deg, #16405f 0%, #0e2c42 100%)',
          fontFamily: 'Helvetica, Arial, sans-serif',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <svg width="110" height="110" viewBox="0 0 120 120">
            <circle cx="60" cy="69" r="21" fill="#b0722a" opacity="0.35" />
            <rect x="79" y="30" width="9" height="16" fill="#fdfcfa" />
            <path
              d="M18,58 L60,22 L102,58"
              fill="none"
              stroke="#fdfcfa"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M28,54 L28,92 M92,54 L92,92" fill="none" stroke="#fdfcfa" strokeWidth="8" strokeLinecap="round" />
            <rect x="47" y="56" width="26" height="26" rx="4" fill="#b0722a" />
            <path d="M24,96 L96,96" fill="none" stroke="#fdfcfa" strokeWidth="8" strokeLinecap="round" />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 54, fontWeight: 800, letterSpacing: 1 }}>PROPERTY COMPANION</div>
            <div style={{ fontSize: 26, opacity: 0.85 }}>{BUSINESS.tagline}</div>
          </div>
        </div>

        <div style={{ fontSize: 44, lineHeight: 1.25, marginTop: 56, maxWidth: 960 }}>
          Lawn, leaves, eavestroughs and snow. One local team, fall to spring.
        </div>

        <div style={{ fontSize: 30, marginTop: 28, color: '#f0c48a' }}>{COPY.photoPromise}</div>
        <div style={{ fontSize: 24, marginTop: 40, opacity: 0.8 }}>{BUSINESS.legalArea}</div>
      </div>
    ),
    size,
  );
}
