import type { SignedPhoto } from '@/lib/photos';
import { photoAlt } from '@/lib/photos';

/**
 * Photos, large. Before/after pairs sit side by side and labelled — that
 * pairing is half the reason people buy Seasons+.
 *
 * The lightbox is pure CSS (`:target`), so it works with JavaScript off, needs
 * no library, and the back button closes it. Previous/Next are plain anchors,
 * which means they're keyboard-navigable for free.
 */
export function PhotoGallery({
  photos,
  visitTypeLabel,
  dateLabel,
}: {
  photos: SignedPhoto[];
  visitTypeLabel: string;
  dateLabel: string;
}) {
  if (photos.length === 0) return null;

  const before = photos.filter((p) => p.kind === 'before');
  const after = photos.filter((p) => p.kind === 'after');
  const pairCount = Math.min(before.length, after.length);

  const pairs = Array.from({ length: pairCount }, (_, i) => ({ before: before[i], after: after[i] }));
  const paired = new Set(pairs.flatMap((pair) => [pair.before.id, pair.after.id]));
  const singles = photos.filter((p) => !paired.has(p.id));

  return (
    <>
      <div className="mt-8 space-y-8">
        {pairs.map((pair) => (
          <figure key={pair.before.id} className="rounded-card border border-line bg-white p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <PhotoTile photo={pair.before} label="Before" {...{ photos, visitTypeLabel, dateLabel }} />
              <PhotoTile photo={pair.after} label="After" {...{ photos, visitTypeLabel, dateLabel }} />
            </div>
            {pair.after.caption ? <figcaption className="mt-3 text-slate">{pair.after.caption}</figcaption> : null}
          </figure>
        ))}

        {singles.map((photo) => (
          <figure key={photo.id}>
            <PhotoTile photo={photo} {...{ photos, visitTypeLabel, dateLabel }} full />
            {photo.caption ? <figcaption className="mt-2 text-slate">{photo.caption}</figcaption> : null}
          </figure>
        ))}
      </div>

      {/* The lightboxes themselves — hidden until their id is the URL target. */}
      {photos.map((photo, index) => {
        const prev = photos[(index - 1 + photos.length) % photos.length];
        const next = photos[(index + 1) % photos.length];
        return (
          <div
            key={`box-${photo.id}`}
            id={`photo-${photo.id}`}
            className="fixed inset-0 z-50 hidden flex-col bg-navy-dark/95 p-4 target:flex"
          >
            <div className="flex justify-end">
              <a
                href="#photos"
                className="min-h-[52px] rounded-card bg-white px-5 py-3 font-sans text-lg font-bold text-navy"
              >
                Close
              </a>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto py-4">
              {photo.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- signed URL, expires in an hour
                <img
                  src={photo.url}
                  alt={photoAlt(photo, visitTypeLabel, dateLabel)}
                  className="max-h-full max-w-full rounded-card object-contain"
                />
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3">
              <a
                href={`#photo-${prev.id}`}
                className="min-h-[52px] rounded-card border-2 border-white px-5 py-3 font-sans text-lg font-bold text-white"
              >
                ← Previous
              </a>
              <p className="font-sans text-white">
                {index + 1} of {photos.length}
              </p>
              <a
                href={`#photo-${next.id}`}
                className="min-h-[52px] rounded-card border-2 border-white px-5 py-3 font-sans text-lg font-bold text-white"
              >
                Next →
              </a>
            </div>
          </div>
        );
      })}
    </>
  );
}

function PhotoTile({
  photo,
  label,
  visitTypeLabel,
  dateLabel,
  full,
}: {
  photo: SignedPhoto;
  label?: string;
  photos: SignedPhoto[];
  visitTypeLabel: string;
  dateLabel: string;
  full?: boolean;
}) {
  if (!photo.url) return null;
  return (
    <a href={`#photo-${photo.id}`} className="block">
      {label ? <span className="mb-2 block font-sans text-lg font-bold text-navy">{label}</span> : null}
      {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, expires in an hour */}
      <img
        src={photo.url}
        alt={photoAlt(photo, visitTypeLabel, dateLabel)}
        className={full ? 'w-full rounded-card' : 'h-56 w-full rounded-card object-cover'}
        loading="lazy"
      />
    </a>
  );
}
