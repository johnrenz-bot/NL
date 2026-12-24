import { galleryImage } from '@/lib/nathlee';
import { MusicArtwork } from './MusicArtwork';

const GALLERY_IDS = [
  'gehlee-hero',
  'nathan-hero',
  'together-hero',
  'gehlee-group',
  'nathan-style',
  'gehlee-homecoming',
  'together-b2',
  'nathan-studio',
  'gehlee-b3',
] as const;

const ASPECTS = [
  'aspect-[4/5]',
  'aspect-square',
  'aspect-[3/4]',
  'aspect-[4/5]',
  'aspect-square',
  'aspect-[4/3]',
  'aspect-[4/5]',
  'aspect-[3/4]',
  'aspect-square',
];

export function VisualGallery() {
  const images = GALLERY_IDS.map((id) => galleryImage(id));

  return (
    <section className="nathlee-shell py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="nathlee-eyebrow">Photography · Verified archive</span>
          <h2 className="nathlee-section-title mt-3">In Frame</h2>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            Real images from the Nathlee archive - portraits, stages, campaigns, and
            PBB moments. No generated faces, no stand-in photographs.
          </p>
        </div>
        <span className="font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
          {images.length} frames · local archive
        </span>
      </div>

      <div className="mt-8 columns-2 gap-3 md:columns-3 [&>*]:mb-3">
        {images.map((image, index) => (
          <figure
            key={image.id}
            className="group relative break-inside-avoid overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container dark:border-white/[0.08] dark:bg-surface-container-low"
          >
            <div className={ASPECTS[index % ASPECTS.length]}>
              <MusicArtwork
                src={image.src}
                alt={image.alt}
                fallbackLabel={image.person === 'both' ? 'NathLee' : image.person}
                imgClassName="transition-transform duration-700 group-hover:scale-105"
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100"
            />
            <figcaption className="absolute inset-x-3 bottom-3 translate-y-0 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-white/80 transition-transform duration-300 group-hover:-translate-y-0.5">
              {image.caption}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
