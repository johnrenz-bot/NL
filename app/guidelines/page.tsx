import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Heart, Shield, Users, Flag, PenTool } from 'lucide-react';
import { PageHero, SectionHeader } from '@/components/ui/PageHero';
import { SectionReveal } from '@/components/EditorialMotion';

export const metadata: Metadata = {
  title: 'Community Guidelines | NathLee Creative Universe',
  description: 'Community guidelines for the NathLee Creative Universe archive and community.',
};

export default function GuidelinesPage() {
  const effectiveDate = 'December 22, 2026';

  const principles = [
    {
      icon: Heart,
      title: 'Credit Creators Fully',
      description: 'Every work in the archive belongs to its original creator. Always preserve the creator&apos;s handle, link back to the original post, and never claim fan work as your own. Our submission form requires permission confirmation for this reason.',
    },
    {
      icon: Users,
      title: 'Respect All Community Members',
      description: 'This is a space for fans of all backgrounds. Harassment, hate speech, doxxing, impersonation, and targeted hostility are not tolerated. Disagreements about ships, interpretations, or creative choices should remain civil.',
    },
    {
      icon: Shield,
      title: 'No Unauthorized Commercial Use',
      description: 'The archive is non-commercial. Do not use works from this site for merchandise, commissions, paywalled content, or any commercial purpose without explicit permission from the original creator.',
    },
    {
      icon: PenTool,
      title: 'Submit Responsibly',
      description: 'Only submit works you have permission to share. The submission form requires you to confirm permission. Do not submit works from private accounts, locked posts, or creators who have requested their work not be archived.',
    },
    {
      icon: Flag,
      title: 'Report Concerns Through Proper Channels',
      description: 'If you see a work that violates these guidelines, infringes copyright, or was posted without permission, use the Admin &amp; Verification page or contact us directly. Do not engage in public callouts or harassment.',
    },
  ];

  const prohibited = [
    'Posting works from creators who have explicitly opted out of archiving',
    'Submitting works from private/locked accounts without permission',
    'Removing or altering creator credits, watermarks, or source links',
    'Re-uploading archive works to other platforms without creator consent',
    'Using the archive to scrape or bulk-download content',
    'Impersonating creators, administrators, or official entities',
    'Harassing creators, submitters, or other community members',
    'Posting NSFW, explicit, or sexually suggestive content involving real people',
    'Promoting hate speech, discrimination, or illegal activities',
    'Spamming the submission queue, collaboration board, or contact forms',
  ];

  return (
    <div>
      <PageHero
        eyebrow="Community"
        title="Community Guidelines"
        description="Our community thrives on mutual respect, proper attribution, and shared love for the creative universe. Please read and follow these guidelines."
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
                Be Kind · Credit Creators · Stay Creative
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
              eyebrow="Our Values"
              title="Guiding Principles"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              These principles guide every interaction in the NathLee Creative Universe &mdash; from the archive to the collaboration board.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {principles.map((principle) => (
                <div key={principle.title} className="nathlee-panel flex flex-col gap-3 p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary dark:bg-accent/12 dark:text-accent">
                    <principle.icon className="h-4.5 w-4.5" />
                  </span>
                  <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-on-surface">
                    {principle.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                    {principle.description}
                  </p>
                </div>
              ))}
            </div>

            <SectionHeader
              index="02"
              eyebrow="Boundaries"
              title="Prohibited Behavior"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              The following actions are not permitted and may result in content removal, submission rejection, or account restrictions:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              {prohibited.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <SectionHeader
              index="03"
              eyebrow="Copyright"
              title="Copyright &amp; Takedowns"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              We take copyright seriously. The archive operates on the principle of <strong>creator consent and attribution</strong>.
            </p>
            <div className="mt-4 space-y-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <p>
                <strong>If you are a creator</strong> and find your work in the archive without your permission, or if the attribution is incorrect, please contact us via the Admin &amp; Verification page. We will promptly:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Remove the work from the public archive</li>
                <li>Correct any attribution errors</li>
                <li>Add your preferred credit and source link if you wish the work to remain</li>
              </ul>
              <p>
                <strong>If you are a rights holder</strong> (agency, label, publisher) and believe content infringes your rights, please provide:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Your name, contact information, and capacity (rights holder or authorized agent)</li>
                <li>Identification of the copyrighted work(s) claimed to be infringed</li>
                <li>Identification of the material to be removed (URL(s) on our site)</li>
                <li>A statement of good-faith belief that use is not authorized</li>
                <li>A statement of accuracy under penalty of perjury</li>
                <li>Your physical or electronic signature</li>
              </ul>
              <p>
                We will respond to valid notices in accordance with applicable law and our commitment to creator rights.
              </p>
            </div>

            <SectionHeader
              index="04"
              eyebrow="Submissions"
              title="Submission Standards"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              All submissions go through admin review before publication. Works are evaluated on:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <li><strong>Permission confirmed:</strong> Submitter has verified they have the creator&apos;s permission or are the creator.</li>
              <li><strong>Proper attribution:</strong> Creator handle, platform, and original post URL are provided.</li>
              <li><strong>Content appropriateness:</strong> Work fits the archive&apos;s creative disciplines and community standards.</li>
              <li><strong>No duplicates:</strong> The same external post is not already archived.</li>
            </ul>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Rejected submissions include a reason. You may resubmit with corrections if the issue was missing information or permission.
            </p>

            <SectionHeader
              index="05"
              eyebrow="Collaboration"
              title="Collaboration Board Etiquette"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              The Collaboration Board is for finding creative partners. Please:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <li>Be clear about what you&apos;re looking for and what you bring to the project.</li>
              <li>Respond to inquiries in a timely manner.</li>
              <li>Communicate openly about timelines, expectations, and credit.</li>
              <li>Honor agreements made with collaborators.</li>
              <li>Report problematic listings or users to admins.</li>
            </ul>

            <SectionHeader
              index="06"
              eyebrow="Moderation"
              title="Moderation &amp; Enforcement"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Administrators review submissions, verification requests, and reported content. Actions may include:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <li>Removing works that violate guidelines or copyright</li>
              <li>Rejecting submissions with explanations</li>
              <li>Rejecting creator claims with insufficient evidence</li>
              <li>Temporarily or permanently restricting submission access for repeated violations</li>
              <li>Removing collaboration board posts that are spam, harassment, or off-topic</li>
            </ul>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Decisions are logged in the immutable verification audit log visible on the Admin page. If you believe a decision was made in error, you may contact us for review.
            </p>

            <SectionHeader
              index="07"
              eyebrow="Contact"
              title="Questions or Concerns?"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              If you have questions about these guidelines, need to report a concern, or want to discuss a moderation decision, please reach out through the <Link href="/admin" className="underline-offset-2 hover:underline">Admin &amp; Verification</Link> page or the submission form.
            </p>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              We&apos;re a small fan-driven team. We appreciate your patience and your help in keeping this community welcoming and respectful.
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