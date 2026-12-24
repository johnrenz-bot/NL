/**
 * Fan-run community websites featured in the home page Community Spotlight.
 *
 * Every value here comes from the community's own public identity - the two
 * supplied X accounts and websites, their names, and the exact URLs. They are
 * independent fan projects, not NathLee-owned accounts, and nothing is
 * invented when a field is missing.
 */

export type CommunityAccent = 'mint' | 'pink';

export interface CommunityShowcaseEntry {
  id: string;
  name: string;
  /** Community X handle, including the leading @. */
  accountHandle: string;
  accountUrl: string;
  websiteUrl: string;
  /** Domain shown in the preview chrome. */
  websiteLabel: string;
  category: string;
  description: string;
  websiteCta: string;
  accent: CommunityAccent;
  /** Real screenshot of the public website, stored locally. */
  previewImage: string;
  previewAlt: string;
}

export const COMMUNITY_SHOWCASE: ReadonlyArray<CommunityShowcaseEntry> = [
  {
    id: 'nathlee-official-funds-tracker',
    name: 'NathLee Official Funds Tracker',
    accountHandle: '@urbereyy',
    accountUrl: 'https://x.com/urbereyy',
    websiteUrl: 'https://nathleeclubofficialfundstracker.lovable.app/',
    websiteLabel: 'nathleeclubofficialfundstracker.lovable.app',
    category: 'Fan Support & Funds Tracking',
    description:
      'A dedicated community project focused on tracking and organizing NathLee fan support and fundraising efforts.',
    websiteCta: 'Explore Website',
    accent: 'mint',
    previewImage: '/images/Community/nathlee-funds-tracker.jpg',
    previewAlt: 'Homepage preview of the NathLee Official Funds Tracker website',
  },
  {
    id: 'nathlee-garden',
    name: 'NathLee Garden',
    accountHandle: '@nathleeclubofc',
    accountUrl: 'https://x.com/nathleeclubofc',
    websiteUrl: 'https://nathlee-garden.emergent.host/',
    websiteLabel: 'nathlee-garden.emergent.host',
    category: 'Fan Community & Creative Space',
    description:
      'A dedicated digital space celebrating NathLee through fan community activities, creative projects, and shared support.',
    websiteCta: 'Visit NathLee Garden',
    accent: 'pink',
    previewImage: '/images/Community/nathlee-garden.jpg',
    previewAlt: 'Homepage preview of the NathLee Garden community website',
  },
];
