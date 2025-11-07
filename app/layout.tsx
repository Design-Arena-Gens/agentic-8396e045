import './globals.css';
import { Playfair_Display, Source_Sans_3 } from 'next/font/google';
import type { Metadata } from 'next';

const display = Playfair_Display({ subsets: ['latin'], variable: '--font-display' });
const body = Source_Sans_3({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'The Constitution of the Taj Mahal',
  description:
    'A cinematic educational animation exploring the artistry, history, and human stories behind the Taj Mahal for learners aged 10-16.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="bg-black text-white">{children}</body>
    </html>
  );
}
