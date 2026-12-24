import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin & Verification · NathLee Creative Universe',
  description: 'Administrator console for creator records, verification, and moderation queues.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
