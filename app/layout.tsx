import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

const appUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'ExamVaults — Cloud Certification Readiness',
    template: '%s · ExamVaults',
  },
  description:
    'Disciplined, measurable preparation for AWS, Azure and Google Cloud certifications. Train daily, track readiness, and walk into the exam prepared.',
  icons: { icon: '/images/logo-icon.png', apple: '/images/logo-icon.png' },
  openGraph: {
    type: 'website',
    siteName: 'ExamVaults',
    title: 'ExamVaults — Cloud Certification Readiness',
    description: 'Clean work. Clean mindset. Clean results.',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#BC0004',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
