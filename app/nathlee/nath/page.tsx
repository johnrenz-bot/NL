import type { Metadata } from 'next';
import { ProfilePage } from '@/components/nathlee/ProfilePage';
import { PROFILE_NATH } from '@/lib/nathlee';

export const metadata: Metadata = {
  title: 'Nathan Garcia | NathLee Creative Universe',
  description:
    "Cebu's Hustling Swag Stunner: dancer, streetwear model, Star Magic actor, and Pinoy Big Brother: Collab 3.0 housemate.",
  openGraph: {
    title: 'Nathan Garcia | NathLee Creative Universe',
    description:
      "Cebu's Hustling Swag Stunner - dance, streetwear, acting, and the PBB journey.",
    type: 'profile',
    images: [
      {
        url: '/images/Nathan/nathan_hero.jpg',
        width: 1440,
        height: 1800,
        alt: 'Nathan Garcia in a camouflage streetwear set',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nathan Garcia | NathLee Creative Universe',
    description:
      "Cebu's Hustling Swag Stunner - dance, streetwear, acting, and the PBB journey.",
    images: ['/images/Nathan/nathan_hero.jpg'],
  },
};

export default function NathanProfilePage() {
  return <ProfilePage profile={PROFILE_NATH} />;
}
