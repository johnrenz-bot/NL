import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'NathLee Café · Cozy Corner',
  description:
    'Step inside NathLee Café — a cozy Korean café-inspired corner with permanent Little Notes, a Polaroid museum, curated daily menu, and persistent Spotify playlist.',
};

export default function CafeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
