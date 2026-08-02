'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import sharp from 'sharp';
import { assertStaff } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { PHOTO_BUCKET } from '@/lib/photos';
import type { PhotoKind } from '@/types/domain';

export type UploadResult = { ok: boolean; uploaded: number; message?: string };

const MAX_BYTES = 15 * 1024 * 1024;
const DISPLAY_MAX_EDGE = 1600;
const THUMB_MAX_EDGE = 400;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

/**
 * Staff-only photo upload.
 *
 * Everything is re-encoded through sharp on the server, which is what strips
 * EXIF: sharp drops all metadata unless you explicitly ask for `withMetadata()`,
 * so GPS coordinates from the GM's phone never reach storage. `.rotate()` reads
 * the orientation tag first so the picture still comes out the right way up.
 *
 * We keep one display size (1600px long edge) and one thumbnail (400px). The
 * original never lands — the display size is the record.
 */
export async function uploadVisitPhotos(formData: FormData): Promise<UploadResult> {
  await assertStaff();

  const visitId = String(formData.get('visitId') ?? '');
  const kind = (String(formData.get('kind') ?? 'general') as PhotoKind) ?? 'general';
  const caption = String(formData.get('caption') ?? '').trim() || null;
  const files = formData.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0);

  if (!visitId) return { ok: false, uploaded: 0, message: 'No visit given.' };
  if (files.length === 0) return { ok: false, uploaded: 0, message: 'No photos chosen.' };

  const db = createAdminClient();

  const { data: visit } = await db.from('visits').select('id, property_id').eq('id', visitId).maybeSingle();
  if (!visit) return { ok: false, uploaded: 0, message: 'That visit no longer exists.' };

  const { data: existing } = await db
    .from('visit_photos')
    .select('sort_order')
    .eq('visit_id', visitId)
    .order('sort_order', { ascending: false })
    .limit(1);
  let sortOrder = (existing?.[0]?.sort_order ?? -1) + 1;

  let uploaded = 0;
  const problems: string[] = [];

  for (const file of files) {
    if (file.size > MAX_BYTES) {
      problems.push(`${file.name} is too big (over 15 MB).`);
      continue;
    }
    if (file.type && !ACCEPTED.includes(file.type)) {
      problems.push(`${file.name} isn’t a photo we can read.`);
      continue;
    }

    try {
      const input = Buffer.from(await file.arrayBuffer());
      const base = sharp(input, { failOn: 'none' }).rotate(); // rotate() = honour orientation, then drop metadata

      const display = await base
        .clone()
        .resize({ width: DISPLAY_MAX_EDGE, height: DISPLAY_MAX_EDGE, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer();

      const thumb = await base
        .clone()
        .resize({ width: THUMB_MAX_EDGE, height: THUMB_MAX_EDGE, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 78, mozjpeg: true })
        .toBuffer();

      const name = randomUUID();
      const path = `${visit.property_id}/${visit.id}/${name}.jpg`;
      const thumbPath = `${visit.property_id}/${visit.id}/${name}_thumb.jpg`;

      const up1 = await db.storage.from(PHOTO_BUCKET).upload(path, display, { contentType: 'image/jpeg' });
      if (up1.error) {
        problems.push(`${file.name} didn’t upload.`);
        continue;
      }
      await db.storage.from(PHOTO_BUCKET).upload(thumbPath, thumb, { contentType: 'image/jpeg' });

      const { error } = await db.from('visit_photos').insert({
        visit_id: visit.id,
        storage_path: path,
        thumb_path: thumbPath,
        caption,
        kind,
        sort_order: sortOrder++,
      });

      if (error) {
        problems.push(`${file.name} uploaded but didn’t save.`);
        continue;
      }

      uploaded += 1;
    } catch {
      // HEIC without libheif support is the likely case here — the phone's
      // browser normally hands us JPEG, but say so plainly if it doesn't.
      problems.push(`${file.name} couldn’t be processed. Try again, or take the photo as JPEG.`);
    }
  }

  revalidatePath(`/admin/visits/${visitId}`);
  revalidatePath(`/portal/visits/${visitId}`);

  return {
    ok: uploaded > 0,
    uploaded,
    message: problems.length ? problems.join(' ') : undefined,
  };
}

/** Staff can pull a photo that shouldn't have gone up. Removes the objects too. */
export async function deleteVisitPhoto(formData: FormData): Promise<void> {
  await assertStaff();
  const photoId = String(formData.get('photoId') ?? '');
  if (!photoId) return;

  const db = createAdminClient();
  const { data: photo } = await db.from('visit_photos').select('*').eq('id', photoId).maybeSingle();
  if (!photo) return;

  const paths = [photo.storage_path, photo.thumb_path].filter(Boolean) as string[];
  await db.storage.from(PHOTO_BUCKET).remove(paths);
  await db.from('visit_photos').delete().eq('id', photoId);

  revalidatePath(`/admin/visits/${photo.visit_id}`);
  revalidatePath(`/portal/visits/${photo.visit_id}`);
}
