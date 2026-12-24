import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Creative Collections · NathLee Creative Universe',
  description:
    'Thematic anthologies uniting AUs, edits, posters, and photography around eras and community milestones.',
};

export default function CollectionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
