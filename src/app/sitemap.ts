import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/** Public pages only — the portal and admin are noindex by definition. */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes: Array<{ path: string; priority: number; changeFrequency: 'monthly' | 'yearly' }> = [
    { path: '/', priority: 1, changeFrequency: 'monthly' },
    { path: '/property-watch', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/lawn-care', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/families', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/contact', priority: 0.6, changeFrequency: 'yearly' },
    { path: '/reserve', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
  ];

  return routes.map((route) => ({
    url: `${SITE}${route.path}`,
    lastModified: new Date('2026-12-11'),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
