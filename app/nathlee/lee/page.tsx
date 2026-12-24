import type { Metadata } from 'next';
import { ProfilePage } from '@/components/nathlee/ProfilePage';
import { PROFILE_LEE } from '@/lib/nathlee';

export const metadata: Metadata = {
  title: 'Gehlee Dangca | NathLee Creative Universe',
  description:
    "Las Piñas' Darling K-pop Idol: Universe Ticket alum, UNIS member, solo artist, and Pinoy Big Brother: Collab 3.0 housemate.",
  openGraph: {
    title: 'Gehlee Dangca | NathLee Creative Universe',
    description:
      "Las Piñas' Darling K-pop Idol - pageantry, Universe Ticket, UNIS, and a solo homecoming.",
    type: 'profile',
    images: [
      {
        url: '/images/Gehlee/Gehlee_hero.jpg',
        width: 3008,
        height: 3008,
        alt: 'Gehlee Dangca in a fuzzy blue cardigan at a cafe counter',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gehlee Dangca | NathLee Creative Universe',
    description:
      "Las Piñas' Darling K-pop Idol - pageantry, Universe Ticket, UNIS, and a solo homecoming.",
    images: ['/images/Gehlee/Gehlee_hero.jpg'],
  },
};

export default function GehleeProfilePage() {
  return <ProfilePage profile={PROFILE_LEE} />;
}
