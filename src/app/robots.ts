import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Member and staff areas are private; the auth routes are noise.
      disallow: ['/portal', '/admin', '/api/', '/auth/', '/login', '/staff'],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
