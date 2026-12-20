import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Providers } from './providers';
import { getServerPortfolioBundle } from '@/lib/portfolioServer';
import {
  deduplicateKeywords,
  parseRobotsDirective,
  resolveSiteUrl,
  toAbsoluteUrl,
} from '@/lib/seo';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export async function generateViewport(): Promise<Viewport> {
  const bundle = await getServerPortfolioBundle();
  return {
    themeColor: bundle.config.seo.themeColor || '#020617',
    colorScheme: 'dark',
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const bundle = await getServerPortfolioBundle();
  const { config, about, skills, projects } = bundle;
  const seo = config.seo;

  const siteUrl = resolveSiteUrl(seo.canonicalUrl);
  const authorName = seo.author?.trim() || about.fullName || 'Ahmed Gafar';
  const defaultTitle =
    seo.metaTitle?.trim() ||
    seo.tabTitle?.trim() ||
    `${authorName} — ${about.jobTitle || 'Full-Stack Software Engineer'}`;
  const siteName = seo.tabTitle?.trim() || defaultTitle;

  const description =
    seo.metaDescription?.trim() ||
    `${authorName} — ${about.jobTitle}. ${about.focusOn} ${about.stack}`.trim();

  const keywords = deduplicateKeywords(
    [
      ...(seo.keywords || []),
      authorName,
      about.jobTitle,
      ...skills.flatMap((g) => g.skills.map((s) => s.name)).slice(0, 12),
      ...projects.flatMap((p) => p.techTags || []).slice(0, 10),
    ],
    30
  );

  const ogImage = toAbsoluteUrl(seo.ogImageUrl || about.avatarUrl, siteUrl);
  const faviconUrl = toAbsoluteUrl(seo.faviconUrl, siteUrl);
  const twitterHandle = seo.twitterHandle?.trim() || undefined;

  const googleVerification =
    seo.googleSiteVerification?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() ||
    undefined;
  const bingVerification =
    seo.bingSiteVerification?.trim() ||
    process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim() ||
    undefined;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: defaultTitle,
      template: `%s | ${authorName}`,
    },
    description,
    applicationName: siteName,
    keywords,
    authors: [{ name: authorName, url: siteUrl }],
    creator: authorName,
    publisher: authorName,
    category: 'technology',
    alternates: {
      canonical: siteUrl,
      types: {
        'text/plain': `${siteUrl}/llms.txt`,
      },
    },
    robots: parseRobotsDirective(seo.robots),
    openGraph: {
      type: 'website',
      url: siteUrl,
      siteName,
      title: defaultTitle,
      description,
      locale: 'en_US',
      images: ogImage ? [{ url: ogImage, alt: defaultTitle }] : undefined,
    },
    twitter: {
      card: seo.twitterCard || 'summary_large_image',
      title: defaultTitle,
      description,
      creator: twitterHandle,
      images: ogImage ? [ogImage] : undefined,
    },
    icons: faviconUrl
      ? {
          icon: [{ url: faviconUrl }],
          shortcut: [{ url: faviconUrl }],
          apple: [{ url: faviconUrl }],
        }
      : undefined,
    verification:
      googleVerification || bingVerification
        ? {
            google: googleVerification,
            other: bingVerification ? { 'msvalidate.01': bingVerification } : undefined,
          }
        : undefined,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialData = await getServerPortfolioBundle();

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-slate-950 text-slate-100 antialiased">
        <Providers initialData={initialData}>{children}</Providers>
      </body>
    </html>
  );
}
