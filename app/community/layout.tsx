import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Community · NathLee Creative Universe',
  description:
    'Join creative challenges, find collaborators on the collaboration board, and follow fandom project announcements.',
};

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
