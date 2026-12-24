import type { Metadata } from 'next';
import { Barlow_Condensed, Commissioner, Cormorant_Garamond } from 'next/font/google';
import './globals.css';
import { I18nProvider } from '@/components/I18nContext';
import { UniverseProvider } from '@/components/UniverseContext';
import { AppShell } from '@/components/AppShell';
import { SupabaseAuthProvider } from '@/components/SupabaseAuthProvider';

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

const commissioner = Commissioner({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-commissioner',
  display: 'swap',
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant-garamond',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'NathLee Creative Universe',
  description: 'A creative universe celebrating the people, stories, video edits, and art behind the fandom.',
  openGraph: {
    title: 'NathLee Creative Universe',
    description: 'A creative universe celebrating the people, stories, video edits, and art behind the fandom.',
    type: 'website',
    siteName: 'NathLee Creative Universe',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NathLee Creative Universe',
    description: 'A creative universe celebrating the people, stories, video edits, and art behind the fandom.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const themeInitScript = `
(function() {
  var root = document.documentElement;
  var dark = false;
  try {
    var stored = localStorage.getItem('nathlee_theme');
    var saved = (stored === 'dark' || stored === 'light' || stored === 'system') ? stored : 'system';
    dark = saved === 'dark' || (saved === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  } catch (e) {
    dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  try {
    var locale = localStorage.getItem('nathlee_locale');
    if (locale === 'ko') root.lang = 'ko';
    else if (locale === 'fil') root.lang = 'tl';
    else root.lang = 'en';
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${barlowCondensed.variable} ${commissioner.variable} ${cormorantGaramond.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- Runtime Google Font keeps offline/CI builds green while loading full Korean glyphs */}
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="atmosphere-canvas text-light-on-background dark:text-on-background font-body min-h-screen flex flex-col antialiased transition-colors duration-200"
      >
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <I18nProvider>
          <SupabaseAuthProvider>
            <UniverseProvider>
              <AppShell>{children}</AppShell>
            </UniverseProvider>
          </SupabaseAuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
