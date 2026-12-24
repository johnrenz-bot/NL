import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Stories & AU Archive · NathLee Creative Universe',
  description:
    'Curated Wattpad and AO3 reading lists with full creator attribution and direct links to the original chapters.',
};

export default function StoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
