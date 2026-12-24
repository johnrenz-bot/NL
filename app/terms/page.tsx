import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PageHero, SectionHeader } from '@/components/ui/PageHero';
import { SectionReveal } from '@/components/EditorialMotion';

export const metadata: Metadata = {
  title: 'Terms of Use | NathLee Creative Universe',
  description: 'Terms of use for the NathLee Creative Universe website and archive.',
};

export default function TermsPage() {
  const effectiveDate = 'December 22, 2026';

  return (
    <div>
      <PageHero
        eyebrow="Legal"
        title="Terms of Use"
        description="Please read these terms carefully before using the NathLee Creative Universe website and archive."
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
                Terms of Use
              </span>
            </div>
          </div>
        }
      />

      <SectionReveal className="nathlee-shell py-12 sm:py-16">
        <div className="max-w-3xl mx-auto">
          <article className="prose prose-invert dark:prose-invert max-w-none">
            <SectionHeader
              index="01"
              eyebrow="Overview"
              title="Acceptance of Terms"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              By accessing or using the NathLee Creative Universe website (<strong>nathlee-creative-universe.vercel.app</strong>), you agree to be bound by these Terms of Use. If you do not agree with any part of these terms, please do not use the website.
            </p>

            <SectionHeader
              index="02"
              eyebrow="Usage"
              title="Acceptable Use"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              You may use the website for personal, non-commercial purposes to browse, discover, and enjoy fan-created works related to Nathan Garcia and Gehlee Dangca. You agree not to:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <li>Scrape, crawl, or extract content from the website using automated tools without permission.</li>
              <li>Attempt to gain unauthorized access to any part of the website, its systems, or its data.</li>
              <li>Upload or transmit viruses, malware, or other harmful code.</li>
              <li>Use the website for any unlawful purpose or in violation of any applicable laws.</li>
              <li>Impersonate any person or entity, or falsely state your affiliation with a creator or organization.</li>
              <li>Interfere with or disrupt the website&apos;s operation, servers, or networks.</li>
            </ul>

            <SectionHeader
              index="03"
              eyebrow="Content"
              title="Intellectual Property"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>NathLee Creative Universe design and code.</strong> The website&apos;s design, layout, code, and original editorial content are owned by the NathLee Creative Universe project and may not be copied, reproduced, or distributed without permission.
            </p>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Fan-created works.</strong> All fan art, video edits, stories, and other creative works displayed in the archive belong to their original creators. We do not claim ownership of any fan-created content. Each work is credited to its creator and links back to the original platform where it was published.
            </p>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Nathan Garcia &amp; Gehlee Dangca content.</strong> Official photos, music, and media related to Nathan Garcia and Gehlee Dangca are the property of their respective rights holders (Star Magic, UNIS, FNC Entertainment, etc.). We do not claim ownership or official affiliation.
            </p>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Third-party media.</strong> Embedded content from X (Twitter), TikTok, Instagram, YouTube, Spotify, Wattpad, and other platforms remains the property of those platforms and their respective creators. We use official embed methods provided by each platform.
            </p>

            <SectionHeader
              index="04"
              eyebrow="Submissions"
              title="User Submissions"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              When you submit a creation to the archive, you confirm that:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <li>You have permission from the original creator to submit the work, or you are the original creator.</li>
              <li>The submission does not violate any third-party intellectual property rights.</li>
              <li>You grant NathLee Creative Universe a non-exclusive license to display the work in the archive with full attribution.</li>
            </ul>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Submissions are reviewed by administrators before publication. We reserve the right to decline any submission that does not meet our standards or that raises copyright concerns.
            </p>

            <SectionHeader
              index="05"
              eyebrow="External Links"
              title="Third-Party Links"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              The website contains links to external platforms (X, TikTok, Instagram, YouTube, Spotify, Wattpad, etc.). These links are provided for convenience and attribution. We do not control, endorse, or assume responsibility for the content, privacy practices, or policies of any third-party websites.
            </p>

            <SectionHeader
              index="06"
              eyebrow="Availability"
              title="Website Availability"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              We strive to keep the website accessible but do not guarantee uninterrupted or error-free operation. The website may be temporarily unavailable for maintenance, updates, or reasons beyond our control. We reserve the right to modify, suspend, or discontinue any part of the website at any time without prior notice.
            </p>

            <SectionHeader
              index="07"
              eyebrow="Disclaimers"
              title="Disclaimers"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              The website is provided <strong>&quot;as is&quot;</strong> and <strong>&quot;as available&quot;</strong> without warranties of any kind, either express or implied. We do not warrant that the website will be secure, error-free, or that any defects will be corrected.
            </p>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              The archive is a fan-driven project and is not affiliated with, endorsed by, or officially connected to Nathan Garcia, Gehlee Dangca, Star Magic, FNC Entertainment, UNIS, ABS-CBN, SBS, or any official entities.
            </p>

            <SectionHeader
              index="08"
              eyebrow="Liability"
              title="Limitation of Liability"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              To the fullest extent permitted by law, NathLee Creative Universe and its administrators shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of or inability to use the website.
            </p>

            <SectionHeader
              index="09"
              eyebrow="Changes"
              title="Changes to These Terms"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              We may update these Terms of Use from time to time. The effective date at the top of this page will be revised accordingly. Continued use of the website after any changes constitutes acceptance of the new terms.
            </p>

            <SectionHeader
              index="10"
              eyebrow="Contact"
              title="Contact Us"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              If you have questions about these Terms of Use, copyright concerns, or takedown requests, please contact us through the <Link href="/admin" className="underline-offset-2 hover:underline">Admin &amp; Verification</Link> page or via the submission form on the website.
            </p>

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