'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Camera, Expand } from 'lucide-react';
import { GALLERY_IMAGES, type GalleryImage, type GalleryPerson } from '@/lib/nathlee';
import { CAFE_MUSEUM_IMAGE_IDS } from '@/lib/cafe/data';
import { useImagePreview, type ImagePreviewItem } from '@/components/ImagePreview';
import { useI18n } from '@/components/I18nContext';
import styles from '@/app/cafe/cafe.module.css';

type MuseumFilter = 'all' | GalleryPerson;

export function NathLeeMuseum() {
  const { openGallery } = useImagePreview();
  const { t } = useI18n();
  const [filter, setFilter] = useState<MuseumFilter>('all');

  const museumPool = useMemo<GalleryImage[]>(() => {
    return CAFE_MUSEUM_IMAGE_IDS.map((id) =>
      GALLERY_IMAGES.find((img) => img.id === id)
    ).filter((img): img is GalleryImage => Boolean(img));
  }, []);

  const filtered = useMemo(
    () => museumPool.filter((img) => filter === 'all' || img.person === filter),
    [museumPool, filter]
  );

  const previewItems = useMemo<ImagePreviewItem[]>(() => {
    return filtered.map((img) => ({
      id: img.id,
      src: img.src,
      alt: img.alt,
      title: img.caption,
      description: t('cafe.museum.archiveCredit'),
      platformLabel: 'NathLee Archive',
      width: img.width,
      height: img.height,
    }));
  }, [filtered, t]);

  const filters: Array<{ id: MuseumFilter; label: string }> = [
    { id: 'all', label: t('cafe.museum.filterAll') },
    { id: 'nath', label: t('cafe.museum.filterNath') },
    { id: 'lee', label: t('cafe.museum.filterLee') },
    { id: 'both', label: t('cafe.museum.filterBoth') },
  ];

  return (
    <section id="museum" className={`${styles.section} ${styles.sectionCream} ${styles.gallerySection}`}>
      <div className="nathlee-shell">
        <div className={styles.sectionHeadRow}>
          <div>
            <span className={styles.cafePill}>
              <Camera className="h-3.5 w-3.5" style={{ color: '#C97A42' }} aria-hidden="true" />
              {t('cafe.museum.eyebrow')}
            </span>
            <h2 className={styles.sectionTitle}>{t('cafe.museum.title')}</h2>
            <p className={styles.sectionDesc}>{t('cafe.museum.description')}</p>
          </div>

          <div role="tablist" aria-label={t('cafe.museum.title')} className={styles.galleryFilters}>
            {filters.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item.id)}
                  className={`${styles.galleryFilterBtn} ${active ? styles.galleryFilterBtnActive : ''}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.masonryGrid} data-lightbox-gallery="cafe-gallery">
          {filtered.map((image, idx) => {
            const personLabel =
              image.person === 'nath'
                ? t('cafe.museum.filterNath')
                : image.person === 'lee'
                  ? t('cafe.museum.filterLee')
                  : t('cafe.museum.filterBoth');
            return (
              <figure key={image.id} className={styles.masonryItem}>
                <button
                  type="button"
                  onClick={() => openGallery(previewItems, idx)}
                  aria-label={`${image.alt} — open image`}
                  className={styles.masonryCard}
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    loading="lazy"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    data-no-lightbox="true"
                    className={styles.masonryImage}
                  />
                  <span className={styles.masonryOverlay} aria-hidden="true">
                    <span className={styles.masonryZoomIcon}><Expand className="h-4 w-4" /></span>
                  </span>
                  <figcaption className={styles.masonryCaption}>
                    <span className={styles.masonryCaptionText}>{image.caption}</span>
                    <span className={styles.masonryCaptionMeta}>{personLabel}</span>
                  </figcaption>
                </button>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
