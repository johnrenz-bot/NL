import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Video Edits & FMVs · NathLee Creative Universe',
  description:
    'Beat-synced edits, FMVs, and stage cuts from the archive, linked directly to their original editors.',
};

export default function EditsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
