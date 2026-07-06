import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Kiosk Pro - Admin Portal',
  description: 'Administration dashboard for Kiosk Pro',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="flex h-screen bg-secondary-50">
          {children}
        </div>
      </body>
    </html>
  );
}
