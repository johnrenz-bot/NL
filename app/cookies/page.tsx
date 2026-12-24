import type { Metadata } from 'next';
import { PageHero, SectionHeader } from '@/components/ui/PageHero';
import { SectionReveal } from '@/components/EditorialMotion';

export const metadata: Metadata = {
  title: 'Cookie Policy | NathLee Creative Universe',
  description: 'Information about cookies and local storage used on the NathLee Creative Universe website.',
};

export default function CookiesPage() {
  const effectiveDate = 'December 22, 2026';

  const cookies = [
    {
      name: 'Firebase Authentication Session',
      category: 'Essential',
      purpose: 'Keeps you signed in across pages. Managed by the Firebase Authentication SDK, which stores session data in your browser (IndexedDB persistence by default) rather than an HTTP-only cookie.',
      duration: 'Until you sign out or clear site data. Firebase expires and rotates tokens automatically.',
      data: 'Authentication tokens handled by the Firebase SDK. No password is ever stored by the website.',
      essential: true,
    },
    {
      name: 'nathlee_theme',
      category: 'Preferences',
      purpose: 'Remembers your theme preference (dark, light, or system) so the site loads with your chosen appearance.',
      duration: 'Persistent (no expiry unless cleared)',
      data: 'One of: "dark", "light", "system"',
      essential: false,
    },
    {
      name: 'nathlee_saved_ids',
      category: 'Preferences',
      purpose: 'Stores the IDs of works you&apos;ve saved to your shelf for quick access.',
      duration: 'Persistent (no expiry unless cleared)',
      data: 'Array of creation IDs (strings). No personal data.',
      essential: false,
    },
    {
      name: 'nathlee_challenge_joined',
      category: 'Preferences',
      purpose: 'Remembers whether you&apos;ve joined the current community challenge.',
      duration: 'Persistent (no expiry unless cleared)',
      data: 'Boolean string ("true" or "false")',
      essential: false,
    },
  ];

  return (
    <div>
      <PageHero
        eyebrow="Legal"
        title="Cookie Policy"
        description="This page explains the cookies and local storage items used on the NathLee Creative Universe website."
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
                Cookie &amp; Storage Policy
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
              title="What Are Cookies &amp; Local Storage?"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Cookies</strong> are small text files stored on your device by your browser when you visit a website. They help websites remember your preferences and session state.
            </p>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Local Storage</strong> (also called <code>localStorage</code>) is a browser feature that allows websites to store key-value pairs on your device with no expiry date. Unlike cookies, localStorage data is never automatically sent to the server with each request &mdash; it stays on your device unless you clear it or the website reads it via JavaScript.
            </p>

            <SectionHeader
              index="02"
              eyebrow="Categories"
              title="Cookies &amp; Storage Used on This Website"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              We use only essential cookies and preference-based localStorage items. We do <strong>not</strong> use analytics cookies, advertising cookies, or third-party tracking cookies.
            </p>

            <div className="mt-6 space-y-6">
              {cookies.map((cookie) => (
                <div
                  key={cookie.name}
                  className="nathlee-card p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-title text-lg font-semibold text-light-on-surface dark:text-on-surface">
                        {cookie.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.1em] ${
                            cookie.essential
                              ? 'border-primary/40 bg-primary/10 text-primary dark:border-secondary/40 dark:bg-secondary/15 dark:text-secondary'
                              : 'border-light-outline-variant bg-light-surface-container text-light-on-surface-variant dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface-variant'
                          }`}
                        >
                          {cookie.category}
                          {cookie.essential && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                        </span>
                      </div>
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                    <div>
                      <dt className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                        Purpose
                      </dt>
                      <dd className="mt-1 text-base leading-relaxed text-light-on-surface dark:text-on-surface">
                        {cookie.purpose}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                        Duration
                      </dt>
                      <dd className="mt-1 text-base leading-relaxed text-light-on-surface dark:text-on-surface">
                        {cookie.duration}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                        Data Stored
                      </dt>
                      <dd className="mt-1 text-base leading-relaxed text-light-on-surface dark:text-on-surface">
                        {cookie.data}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>

            <SectionHeader
              index="03"
              eyebrow="Third Party"
              title="Third-Party Cookies &amp; Embeds"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              When you view pages with embedded content from external platforms, those platforms may set their own cookies or use localStorage:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-3 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <li>
                <strong>X (Twitter) embeds:</strong> May set cookies for analytics and personalization. See <a href="https://help.twitter.com/en/rules-policies/twitter-cookies" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Twitter&apos;s Cookie Policy</a>.
              </li>
              <li>
                <strong>TikTok embeds:</strong> May set cookies for player preferences and analytics. See <a href="https://www.tiktok.com/legal/page/global/cookie-policy/en" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">TikTok&apos;s Cookie Policy</a>.
              </li>
              <li>
                <strong>Instagram embeds:</strong> May set cookies via Meta&apos;s infrastructure. See <a href="https://www.facebook.com/policies/cookies/" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Meta&apos;s Cookie Policy</a>.
              </li>
              <li>
                <strong>YouTube embeds:</strong> May set cookies for player preferences and analytics. See <a href="https://policies.google.com/technologies/cookies" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Google&apos;s Cookie Policy</a>.
              </li>
              <li>
                <strong>Spotify embeds:</strong> May set cookies for playback state and analytics. See <a href="https://www.spotify.com/cookies" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Spotify&apos;s Cookie Policy</a>.
              </li>
              <li>
                <strong>Wattpad embeds:</strong> May set cookies for session and preferences. See Wattpad&apos;s privacy policy.
              </li>
            </ul>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              We use official embed methods provided by each platform. We do not control the cookies these platforms set, and their cookie practices are governed by their own policies.
            </p>

            <SectionHeader
              index="04"
              eyebrow="Control"
              title="Managing Your Preferences"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Theme, saved shelf, and challenge participation:</strong> These are stored in your browser&apos;s localStorage. You can clear them at any time:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <li>Use the theme toggle in the header or mobile menu to change your theme preference (this updates localStorage immediately).</li>
              <li>Use the &quot;Saved Shelf&quot; button to view and remove saved works.</li>
              <li>Use the &quot;Join Challenge&quot; / &quot;Joined Challenge&quot; button on the Community page to toggle challenge participation.</li>
              <li>Clear your browser&apos;s site data for this domain to reset all localStorage items at once.</li>
            </ul>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Authentication session data:</strong> This is essential for the sign-in functionality. You can sign out using the Saved Shelf drawer (Account section) or clear all site data in your browser settings to end your session.
            </p>
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong>Browser settings:</strong> Most browsers allow you to block or delete cookies and localStorage. Note that blocking essential cookies will prevent you from signing in and using submission features.
            </p>

            <SectionHeader
              index="05"
              eyebrow="Updates"
              title="Changes to This Policy"
            />
            <p className="mt-4 text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              We may update this Cookie Policy to reflect changes in our practices or legal requirements. The effective date at the top of this page will be revised. Continued use of the website after changes constitutes acceptance.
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