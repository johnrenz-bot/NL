import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Discover · NathLee Creative Universe',
  description:
    'Browse the NathLee archive: fan art, video edits, AUs, and community uploads from X, TikTok, and Instagram - every work credited to its creator.',
};

export default function DiscoverLayout({ children }: { children: React.ReactNode }) {
  return children;
}
