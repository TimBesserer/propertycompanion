import 'server-only';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { VisitPhoto } from '@/types/domain';

export const PHOTO_BUCKET = 'visit-photos';
export const SIGNED_URL_TTL_SECONDS = 60 * 60; // one hour

export type SignedPhoto = VisitPhoto & {
  url: string | null;
  thumbUrl: string | null;
};

/**
 * The only way a photo reaches a browser.
 *
 * 1. Read `visit_photos` through the **user-scoped** client, so RLS proves the
 *    viewer may see this visit at all. If they may not, the query returns
 *    nothing and we sign nothing.
 * 2. Only then mint short-lived signed URLs with the service role.
 *
 * Raw storage paths never reach the client, and the bucket has no public
 * policies, so a leaked path is worth nothing on its own.
 */
export async function getVisitPhotos(visitId: string): Promise<SignedPhoto[]> {
  const supabase = await createClient();
  const { data: photos } = await supabase
    .from('visit_photos')
    .select('*')
    .eq('visit_id', visitId)
    .order('sort_order', { ascending: true });

  if (!photos || photos.length === 0) return [];

  return signPhotos(photos);
}

/** Signs an already-authorised set of photo rows. */
export async function signPhotos(photos: VisitPhoto[]): Promise<SignedPhoto[]> {
  if (photos.length === 0) return [];

  try {
    const admin = createAdminClient();
    const paths = photos.flatMap((p) => [p.storage_path, p.thumb_path].filter(Boolean) as string[]);
    const { data: signed } = await admin.storage.from(PHOTO_BUCKET).createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

    const byPath = new Map<string, string>();
    for (const entry of signed ?? []) {
      if (entry.path && entry.signedUrl) byPath.set(entry.path, entry.signedUrl);
    }

    return photos.map((photo) => ({
      ...photo,
      url: byPath.get(photo.storage_path) ?? null,
      thumbUrl: (photo.thumb_path ? byPath.get(photo.thumb_path) : null) ?? byPath.get(photo.storage_path) ?? null,
    }));
  } catch (err) {
    console.error('[photos] could not sign urls', err);
    return photos.map((photo) => ({ ...photo, url: null, thumbUrl: null }));
  }
}

/**
 * Photos for a whole timeline in two round trips instead of one per visit:
 * a single RLS-checked select, then a single batch of signed URLs.
 */
export async function getPhotosForVisits(visitIds: string[]): Promise<Map<string, SignedPhoto[]>> {
  const out = new Map<string, SignedPhoto[]>();
  if (visitIds.length === 0) return out;

  const supabase = await createClient();
  const { data: photos } = await supabase
    .from('visit_photos')
    .select('*')
    .in('visit_id', visitIds)
    .order('sort_order', { ascending: true });

  const signed = await signPhotos(photos ?? []);
  for (const photo of signed) {
    const list = out.get(photo.visit_id) ?? [];
    list.push(photo);
    out.set(photo.visit_id, list);
  }
  return out;
}

/** The lead thumbnail for a visit card, or null when there are no photos yet. */
export async function getVisitCoverPhoto(visitId: string): Promise<SignedPhoto | null> {
  const photos = await getVisitPhotos(visitId);
  if (photos.length === 0) return null;
  // Prefer an "after" shot — that's the one that answers "did they come?".
  return photos.find((p) => p.kind === 'after') ?? photos[0];
}

export function photoAlt(photo: VisitPhoto, visitTypeLabel: string, dateLabel: string): string {
  return photo.caption?.trim() || `${visitTypeLabel} photo, ${dateLabel}`;
}
