import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Palette } from 'lucide-react';
import { FanArtGallery } from '@/components/fanart/FanArtGallery';
import { PageHero } from '@/components/ui/PageHero';
import { FAN_ART_CREATORS, FAN_ARTWORKS } from '@/lib/fanArt';

export const metadata: Metadata = {
  title: 'Fan Art Gallery | NathLee Creative Universe',
  description:
    'An editorial archive of NathLee and Nathan fan artwork, credited to the original creators with links to their profiles and original posts.',
};

export default function FanArtPage() {
  const nathleeCount = FAN_ARTWORKS.filter((artwork) => artwork.subject === 'Nathlee').length;
  const nathanCount = FAN_ARTWORKS.filter((artwork) => artwork.subject === 'Nathan').length;
  const gehleeCount = FAN_ARTWORKS.filter((artwork) => artwork.subject === 'Gehlee').length;

  return (
    <div>
      <PageHero
        eyebrow="Gallery · Fan Art Archive"
        title={
          <>
            Fan Art{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              Gallery
            </span>
          </>
        }
        description="Original NathLee and Nathan artwork from the community archive. Every piece is shown from its local file at its real aspect ratio, credited to its creator, and linked back to the original post - no guessed names, no invented engagement."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              {FAN_ARTWORKS.length} artworks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {FAN_ART_CREATORS.length} credited artists
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {nathleeCount} Nathlee · {nathanCount} Nathan · {gehleeCount} Gehlee
            </span>
          </>
        }
        actions={
          <>
            <Link href="/creators" className="nathlee-btn-primary h-11 px-5 text-[11px]">
              Meet the creators
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link href="/discover" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
              <Palette className="h-4 w-4" />
              Open Discover
            </Link>
          </>
        }
      />

      <section className="nathlee-shell py-10 sm:py-14">
        <FanArtGallery artworks={FAN_ARTWORKS} withSubjectFilter />
      </section>
    </div>
  );
}
