import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Shield, Database, Cookie, Users, Globe, Mail } from 'lucide-react';
import { PageHero, SectionHeader } from '@/components/ui/PageHero';
import { SectionReveal } from '@/components/EditorialMotion';

export const metadata: Metadata = {
  title: 'Privacy Policy | NathLee Creative Universe',
  description: 'Privacy policy explaining what information we collect, how we use it, and your rights.',
};

export default function PrivacyPage() {
  const effectiveDate = 'December 22, 2026';

  const sections = [
    {
      index: '01',
      icon: Shield,
      eyebrow: 'Data Collection',
      title: 'Information We Collect',
      items: [
        {
          title: 'Account & Authentication Data',
          description: 'When you sign in with Google, we receive your name, email address, and profile picture from Google. This is used to identify you for submissions, saved items, and admin functions. We do not store your Google password or authentication tokens beyond the session.',
        },
        {
          title: 'Submitted Content',
          description: 'When you submit a creation, we collect the title, description, creator handle, platform URL, category, and any media files you upload. We also store your user ID and handle for attribution and moderation purposes.',
        },
        {
          title: 'Saved Shelf & Preferences',
          description: 'Your saved works (stored locally in your browser&apos;s localStorage) and theme preference (dark/light/system) are stored on your device only. They are not sent to our servers.',
        },
        {
          title: 'Creator Claims & Verification',
          description: 'If you submit a creator verification request, we collect your display name, requested handle, role, platform username, profile URL, and evidence notes. This is used solely for the verification review process.',
        },
        {
          title: 'Analytics & Usage Data',
          description: 'We do not currently use third-party analytics services (such as Google Analytics). Server logs may record standard access information (IP address, browser type, requested pages) for security and operational purposes only.',
        },
        {
          title: 'Third-Party Embeds',
          description: 'Pages with embedded content from X, TikTok, Instagram, YouTube, Spotify, or Wattpad may load resources from those platforms. Those platforms may collect their own usage data according to their privacy policies. We use official embed methods and do not pass additional data to them.',
        },
      ],
    },
    {
      index: '02',
      icon: Database,
      eyebrow: 'Data Usage',
      title: 'How We Use Your Information',
      items: [
        {
          title: 'Provide Core Features',
          description: 'Authentication, saving works to your shelf, submitting creations, claiming creator profiles, and managing verification requests.',
        },
        {
          title: 'Moderation & Safety',
          description: 'Reviewing submissions, verifying creator identities, preventing spam and abuse, and maintaining the integrity of the archive.',
        },
        {
          title: 'Communication',
          description: 'Sending toast notifications for your actions (save confirmations, submission status). We do not send marketing emails or newsletters.',
        },
        {
          title: 'Legal Compliance',
          description: 'Responding to valid legal requests, copyright takedown notices, and protecting our rights and the rights of creators.',
        },
      ],
    },
    {
      index: '03',
      icon: Users,
      eyebrow: 'Data Sharing',
      title: 'Third-Party Services',
      items: [
        {
          title: 'Firebase (Google)',
          description: 'Authentication, Firestore database, and Cloud Storage for media uploads. Data is processed on Google&apos;s infrastructure. See <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Google&apos;s Privacy Policy</a>.',
        },
        {
          title: 'Social Media Platforms',
          description: 'When you view embedded posts from X, TikTok, Instagram, or YouTube, those platforms may receive information about your visit. We do not control their data practices.',
        },
        {
          title: 'Spotify',
          description: 'The Music Lounge uses the official Spotify embed player. Spotify may collect data according to their <a href="https://www.spotify.com/privacy" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Privacy Policy</a>.',
        },
        {
          title: 'Vercel',
          description: 'Hosting and edge functions. Vercel processes request logs for performance and security. See <a href="https://vercel.com/privacy" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Vercel&apos;s Privacy Policy</a>.',
        },
      ],
    },
    {
      index: '04',
      icon: Cookie,
      eyebrow: 'Storage',
      title: 'Cookies & Local Storage',
      items: [
        {
          title: 'Authentication Session Data',
          description: 'The Firebase Authentication SDK keeps your sign-in session in your browser (IndexedDB persistence by default), which is essential for staying signed in. Signing out or clearing site data ends the session.',
        },
        {
          title: 'Theme Preference',
          description: 'Your dark/light/system theme choice is stored in localStorage (<code>nathlee_theme</code>) on your device. This is never sent to our servers.',
        },
        {
          title: 'Saved Shelf',
          description: 'Work IDs you save are stored in localStorage (<code>nathlee_saved_ids</code>) on your device only.',
        },
        {
          title: 'Challenge Participation',
          description: 'Whether you&apos;ve joined the community challenge is stored in localStorage (<code>nathlee_challenge_joined</code>).',
        },
        {
          title: 'No Tracking Cookies',
          description: 'We do not use advertising cookies, analytics cookies, or third-party tracking cookies.',
        },
      ],
    },
    {
      index: '05',
      icon: Globe,
      eyebrow: 'Your Rights',
      title: 'Data Subject Rights (Philippines DPA & General)',
      items: [
        {
          title: 'Access & Portability',
          description: 'You can request a copy of the personal data we hold about you. Contact us via the Admin page.',
        },
        {
          title: 'Correction',
          description: 'You can ask us to correct inaccurate or incomplete data. Creator profile data can be updated via the Admin Console (if verified) or by contacting us.',
        },
        {
          title: 'Deletion',
          description: 'You can request deletion of your account and associated data by contacting us. Approved archive works stay attributed to their original creators; moderation and audit records may be kept in minimized form where necessary for accountability.',
        },
        {
          title: 'Objection & Restriction',
          description: 'You can object to processing of your data for certain purposes or request restriction of processing.',
        },
        {
          title: 'Withdraw Consent',
          description: 'Where processing is based on consent (e.g., optional profile fields), you can withdraw consent at any time.',
        },
        {
          title: 'Philippines Data Privacy Act (RA 10173)',
          description: 'As a website accessible in the Philippines, we recognize the rights of data subjects under the Data Privacy Act of 2012, including the right to be informed, access, object, erasure, damages, data portability, and to file a complaint with the National Privacy Commission.',
        },
      ],
    },
    {
      index: '06',
      icon: Database,
      eyebrow: 'Retention',
      title: 'Data Retention',
      items: [
        {
          title: 'Account Data',
          description: 'Kept while your account is active. Deletion requests are reviewed and processed by the administrators.',
        },
        {
          title: 'Submissions & Archive Works',
          description: 'Approved works remain in the public archive indefinitely with creator attribution. Rejected submissions stay in the moderation record until an administrator removes them.',
        },
        {
          title: 'Verification Records',
          description: 'Audit entries are retained for transparency and accountability, and are immutable by design.',
        },
        {
          title: 'Local Storage Data',
          description: 'Theme, saved shelf, and challenge participation persist until you clear your browser data or manually remove them.',
        },
        {
          title: 'Server Logs',
          description: 'Standard access logs are kept only as long as needed for security and troubleshooting, following the hosting provider&apos;s retention settings.',
        },
      ],
    },
    {
      index: '07',
      icon: Shield,
      eyebrow: 'Security',
      title: 'Data Security',
      items: [
        {
          title: 'Encryption',
          description: 'All data in transit is encrypted via HTTPS/TLS. Data at rest in Firebase is encrypted by Google Cloud.',
        },
        {
          title: 'Access Control',
          description: 'Firestore security rules restrict data access. Only authenticated users can write their own data; admin functions require verified admin status.',
        },
        {
          title: 'No Sensitive Data',
          description: 'We do not collect government IDs, financial information, health data, or other sensitive personal information.',
        },
        {
          title: 'Incident Response',
          description: 'In the event of a data breach, we will notify affected users and relevant authorities as required by law.',
        },
      ],
    },
    {
      index: '08',
      icon: Mail,
      eyebrow: 'Contact',
      title: 'Contact & Complaints',
      items: [
        {
          title: 'Privacy Inquiries',
          description: 'For questions about this policy or your data, use the Admin &amp; Verification page contact options or the submission form.',
        },
        {
          title: 'Data Protection Officer',
          description: 'As a fan-driven project, we do not have a designated Data Protection Officer. Privacy inquiries are handled by the site administrators.',
        },
        {
          title: 'Regulatory Complaints',
          description: 'If you believe your data protection rights have been violated, you may file a complaint with the National Privacy Commission (Philippines) or your local data protection authority.',
        },
      ],
    },
  ];

  return (
    <div>
      <PageHero
        eyebrow="Legal"
        title="Privacy Policy"
        description="We respect your privacy. This policy explains what information we collect, how we use it, and your rights."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              Effective {effectiveDate}
            </span>
          </>
        }
        visual={
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container dark:border-white/[0.08] dark:bg-surface-container-low">
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-editorial text-3xl italic text-light-on-surface-variant dark:text-on-surface-variant">
                Your Privacy Matters
              </span>
            </div>
          </div>
        }
      />

      <SectionReveal className="nathlee-shell py-12 sm:py-16">
        <div className="max-w-3xl mx-auto">
          <article className="prose prose-invert dark:prose-invert max-w-none">
            {sections.map((section) => (
              <div key={section.index}>
                <SectionHeader
                  index={section.index}
                  eyebrow={section.eyebrow}
                  title={section.title}
                />
                <div className="mt-4 space-y-6">
                  {section.items.map((item, i) => (
                    <div key={`${section.index}-${i}`} className="flex flex-col gap-2">
                      <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-on-surface">
                        {item.title}
                      </h3>
                      <p className="text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="mt-8 pt-6 border-t border-light-outline-variant dark:border-outline-variant">
              <p className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                Last updated: {effectiveDate}
              </p>
            </div>
          </article>
        </div>
      </SectionReveal>
    </div>
  );
}