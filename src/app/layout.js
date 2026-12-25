import { Inter } from 'next/font/google';
import Refraction from '@/components/Refraction';
import StoreProvider from '@/components/Store';
import { themeScript } from '@/lib/theme';
import '@/kit/glass.css';
import './globals.css';

// Fallback after the system fonts, so it is only downloaded where those are missing.
const inter = Inter({ variable: '--font-inter', subsets: ['latin'], preload: false });

const title = 'Spare Parts Management: inventory demo';
const description = 'Demo of a car spare parts inventory: products, suppliers and stock levels, using made-up data.';

export const metadata = {
  metadataBase: new URL('https://abdullah-spare-parts.vercel.app'),
  title,
  description,
  openGraph: { title, description, images: ['/og.png'], type: 'website' },
};

export const viewport = { viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <p className="banner" data-notice>Portfolio demo with made-up data.</p>
        <StoreProvider>{children}</StoreProvider>
        <Refraction />
      </body>
    </html>
  );
}
