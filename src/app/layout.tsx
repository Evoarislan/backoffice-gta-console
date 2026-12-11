import type { Metadata } from 'next';
import './globals.css';
import { Sidebar } from '@/components/Sidebar';
import { DEMO_COMPANY } from '@/lib/data/company';

export const metadata: Metadata = {
  title: 'BackOffice GTA',
  description: 'Operator console for done-for-you invoicing and invoice chasing.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>
        <div className="shell">
          <Sidebar company={DEMO_COMPANY} />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
