/**
 * Central registry of archived fan artwork.
 *
 * One entry powers the dedicated fan art gallery, the Discover feed entries,
 * and the creator directory / creator contribution galleries. To add artwork:
 * place the file under `public/images/Fanart/<Subject>/` and add one entry
 * here. Creator relationships are derived from `creatorUsername` - never
 * stored twice.
 *
 * Every path, creator and source link below is taken from the supplied
 * archive; nothing is invented. Width and height are the real pixel
 * dimensions of the local file so galleries keep the original ratio.
 */

import { creatorProfileHref } from './creatorIdentity';

export type FanArtSubject = 'Nathlee' | 'Nathan' | 'Gehlee';

export const FAN_ART_SUBJECTS: ReadonlyArray<FanArtSubject> = ['Nathlee', 'Nathan', 'Gehlee'];

export interface FanArtwork {
  id: string;
  /** Site-relative local image path (the primary display source). */
  image: string;
  width: number;
  height: number;
  /** Exact creator username as supplied, without the leading @. */
  creatorUsername: string;
  subject: FanArtSubject;
  category: 'Fan Art';
  /** Original public post URL. */
  sourceUrl: string;
}

const NATHLEE_DIR = '/images/Fanart/Nathlee';
const NATHAN_DIR = '/images/Fanart/Nathan';
const GEHLEE_DIR = '/images/Fanart/Gehlee';

export const FAN_ARTWORKS: ReadonlyArray<FanArtwork> = [
  {
    id: 'fanart-nathlee-reiinyourhms',
    image: `${NATHLEE_DIR}/@reiinyourhms.png`,
    width: 675,
    height: 1200,
    creatorUsername: 'reiinyourhms',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/reiinyourhms/status/2135915722933199264',
  },
  {
    id: 'fanart-nathlee-parcsides',
    image: `${NATHLEE_DIR}/@parcsides.png`,
    width: 1080,
    height: 1199,
    creatorUsername: 'parcsides',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/parcsides/status/2135618904173293710',
  },
  {
    id: 'fanart-gehlee-parcsides',
    image: `${GEHLEE_DIR}/@parcsides.png`,
    width: 1080,
    height: 1199,
    creatorUsername: 'parcsides',
    subject: 'Gehlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/parcsides/status/2135618904173293710',
  },
  {
    id: 'fanart-nathlee-shonovar-2',
    image: `${NATHLEE_DIR}/@shonovar(1).png`,
    width: 2048,
    height: 1448,
    creatorUsername: 'shonovar',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/shonovar/status/2135743284094103800',
  },
  {
    id: 'fanart-nathlee-lovstunned',
    image: `${NATHLEE_DIR}/@lovstunned.png`,
    width: 1200,
    height: 1200,
    creatorUsername: 'lovstunned',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/lovstunned/status/2132989333149749466/photo/1',
  },
  {
    id: 'fanart-nathlee-natadecocoo',
    image: `${NATHLEE_DIR}/@natadecocoo.png`,
    width: 1023,
    height: 1200,
    creatorUsername: 'natadecocoo',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/expiredhumanzx/status/2133061633630990465/photo/1',
  },
  {
    id: 'fanart-nathlee-parkhandaily',
    image: `${NATHLEE_DIR}/@parkhandaily.png`,
    width: 1200,
    height: 1200,
    creatorUsername: 'parkhandaily',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/parkhandaily/status/2133541237282287722/photo/1',
  },
  {
    id: 'fanart-nathlee-shonovar',
    image: `${NATHLEE_DIR}/@shonovar.png`,
    width: 848,
    height: 1199,
    creatorUsername: 'shonovar',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/shonovar/status/2134309161525747938/photo/1',
  },
  {
    id: 'fanart-nathlee-shonovar-1',
    image: `${NATHLEE_DIR}/@shonovar1.png`,
    width: 1199,
    height: 1121,
    creatorUsername: 'shonovar',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/shonovar/status/2128459510784442477/photo/1',
  },
  {
    id: 'fanart-nathlee-sjsjkdsv',
    image: `${NATHLEE_DIR}/@sjsjkdsv.png`,
    width: 2048,
    height: 1552,
    creatorUsername: 'sjsjkdsv',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/sjsjkdsv/status/2133503951945523482/photo/1',
  },
  {
    id: 'fanart-nathlee-spideriiiielies',
    image: `${NATHLEE_DIR}/@spiderIiIielies.png`,
    width: 2048,
    height: 1582,
    creatorUsername: 'spiderIiIielies',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/spiderIiIielies/status/2126958213694398951/photo/1',
  },
  {
    id: 'fanart-nathlee-streetflwxr',
    image: `${NATHLEE_DIR}/@streetflwxr.png`,
    width: 2048,
    height: 1423,
    creatorUsername: 'streetflwxr',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/streetflwxr/status/2135130961566371932/photo/1',
  },
  {
    id: 'fanart-nathlee-streetflwxr-1',
    image: `${NATHLEE_DIR}/@streetflwxr(1).png`,
    width: 2048,
    height: 1152,
    creatorUsername: 'streetflwxr',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/streetflwxr/status/2126757404612383229/photo/1',
  },
  {
    id: 'fanart-nathlee-borgiryumyumm',
    image: `${NATHLEE_DIR}/@borgiryumyumm.png`,
    width: 2048,
    height: 1400,
    creatorUsername: 'borgiryumyumm',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/borgiryumyumm/status/2135750926959092073',
  },
  {
    id: 'fanart-nathlee-mystrwbrrycggrt',
    image: `${NATHLEE_DIR}/@mystrwbrrycggrt.png`,
    width: 1165,
    height: 1200,
    creatorUsername: 'mystrwbrrycggrt',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/mystrwbrrycggrt/status/2135560927386952126',
  },
  {
    id: 'fanart-nathlee-anniee940027',
    image: `${NATHLEE_DIR}/@anniee940027.png`,
    width: 1200,
    height: 1200,
    creatorUsername: 'anniee940027',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/anniee940027/status/2135737613172810086',
  },
  {
    id: 'fanart-nathlee-alipin_24',
    image: `${NATHLEE_DIR}/@alipin_24.png`,
    width: 900,
    height: 1200,
    creatorUsername: 'alipin_24',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/alipin_24/status/2135735687966314993',
  },
  {
    id: 'fanart-nathlee-a_1_6_3_4',
    image: `${NATHLEE_DIR}/@A_1_6_3_4.png`,
    width: 889,
    height: 1200,
    creatorUsername: 'A_1_6_3_4',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/A_1_6_3_4/status/2135533156464005385',
  },
  {
    id: 'fanart-nathlee-lopsidedjooya',
    image: `${NATHLEE_DIR}/@lopsidedjooya.png`,
    width: 848,
    height: 1199,
    creatorUsername: 'lopsidedjooya',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/lopsidedjooya/status/2135575705291214904',
  },
  {
    id: 'fanart-nathlee-_yuchaner',
    image: `${NATHLEE_DIR}/@_yuchaner.png`,
    width: 900,
    height: 1200,
    creatorUsername: '_yuchaner',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/_yuchaner/status/2135043981256090088',
  },
  {
    id: 'fanart-nathlee-dinotthaur',
    image: `${NATHLEE_DIR}/@dinotthaur.png`,
    width: 846,
    height: 1200,
    creatorUsername: 'dinotthaur',
    subject: 'Nathlee',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/dinotthaur/status/2134781132042547359',
  },
  {
    id: 'fanart-nathan-653___o',
    image: `${NATHAN_DIR}/@653___o.png`,
    width: 1200,
    height: 1200,
    creatorUsername: '653___o',
    subject: 'Nathan',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/653___o/status/2135030644187238414',
  },
  {
    id: 'fanart-nathan-shonovar',
    image: `${NATHAN_DIR}/@shonovar.png`,
    width: 2048,
    height: 1536,
    creatorUsername: 'shonovar',
    subject: 'Nathan',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/shonovar/status/2133068816762736811/photo/1',
  },
  {
    id: 'fanart-nathan-shonovar-1',
    image: `${NATHAN_DIR}/@shonovar1.png`,
    width: 910,
    height: 1200,
    creatorUsername: 'shonovar',
    subject: 'Nathan',
    category: 'Fan Art',
    sourceUrl: 'https://x.com/shonovar/status/2133200505967087712/photo/1',
  },
];

export interface FanArtCreator {
  /** Exact username as supplied. */
  username: string;
  /** Public X profile of the creator. */
  profileUrl: string;
  artworkIds: string[];
}

/** Public X profile URL for a creator username. */
export function fanArtCreatorProfileUrl(username: string): string {
  return `https://x.com/${encodeURIComponent(username.replace(/^@+/, ''))}`;
}

/** Internal creator directory profile for a fan artist. */
export function fanArtCreatorHref(username: string): string {
  return creatorProfileHref(username) ?? '/creators';
}

/** Creator list derived from the artwork registry - never stored separately. */
export const FAN_ART_CREATORS: ReadonlyArray<FanArtCreator> = (() => {
  const byKey = new Map<string, FanArtCreator>();
  for (const artwork of FAN_ARTWORKS) {
    const key = artwork.creatorUsername.toLowerCase();
    const existing = byKey.get(key);
    if (existing) {
      existing.artworkIds.push(artwork.id);
      continue;
    }
    byKey.set(key, {
      username: artwork.creatorUsername,
      profileUrl: fanArtCreatorProfileUrl(artwork.creatorUsername),
      artworkIds: [artwork.id],
    });
  }
  return Array.from(byKey.values());
})();

export function fanArtCreatorFor(username: string): FanArtCreator | undefined {
  const key = username.replace(/^@+/, '').trim().toLowerCase();
  return FAN_ART_CREATORS.find((creator) => creator.username.toLowerCase() === key);
}

export function fanArtworksByCreator(username: string): FanArtwork[] {
  const key = username.replace(/^@+/, '').trim().toLowerCase();
  return FAN_ARTWORKS.filter((artwork) => artwork.creatorUsername.toLowerCase() === key);
}

export function fanArtSubjectsFor(username: string): FanArtSubject[] {
  const seen = new Set<FanArtSubject>();
  const subjects: FanArtSubject[] = [];
  for (const artwork of fanArtworksByCreator(username)) {
    if (seen.has(artwork.subject)) continue;
    seen.add(artwork.subject);
    subjects.push(artwork.subject);
  }
  return subjects;
}
