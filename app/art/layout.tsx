import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Art & Design Gallery · NathLee Creative Universe',
  description:
    'Editorial posters, risograph zine spreads, digital portraits, and packaging concepts from the archive.',
};

export default function ArtLayout({ children }: { children: React.ReactNode }) {
  return children;
}
