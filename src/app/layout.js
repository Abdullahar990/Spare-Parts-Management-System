import StoreProvider from '@/components/Store';
import './globals.css';

const title = 'Spare Parts Management: inventory demo';
const description = 'Demo of a car spare parts inventory: products, suppliers and stock levels, using made-up data.';

export const metadata = {
  metadataBase: new URL('https://abdullah-spare-parts.vercel.app'),
  title,
  description,
  openGraph: { title, description, images: ['/og.png'], type: 'website' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <p className="banner">Portfolio demo with made-up data.</p>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
