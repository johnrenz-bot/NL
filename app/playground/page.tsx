import type { Metadata } from 'next';
import { PlaygroundPage } from '@/components/playground/PlaygroundPage';

export const metadata: Metadata = {
  title: 'NathLee Game Hub · Games & Little Adventures',
  description:
    'Play NathLee Flip & Match, explore quick-play experiences, and preview coming-soon games starring NATHY and LEELIE in the NathLee Game Hub.',
};

export default function Page() {
  return <PlaygroundPage />;
}
