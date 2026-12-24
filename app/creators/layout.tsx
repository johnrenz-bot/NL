import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Creators · NathLee Creative Universe',
  description:
    'The public creator directory: verified fan artists, editors, writers, and designers with their connected social accounts and sourced statistics.',
};

export default function CreatorsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
