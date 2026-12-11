import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: `${BUSINESS.name} — ${BUSINESS.tagline}`,
    template: `%s · ${BUSINESS.name}`,
  },
  description: `Property Watch for empty homes and cottages, and lawn care from April 2027, in ${BUSINESS.legalArea}. Quoted per property, billed monthly, with the photos emailed to you after every visit.`,
  applicationName: BUSINESS.name,
};

export const viewport: Viewport = {
  themeColor: '#16405f',
  width: 'device-width',
  initialScale: 1,
  // Never block zoom — seniors pinch.
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>
        {children}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-571NB3PRLS"
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-571NB3PRLS');
          `}
        </Script>
      </body>
    </html>
  );
}
