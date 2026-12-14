import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { FinderBoard } from '@/components/finder/FinderBoard';

export const metadata: Metadata = { title: 'Client Finder · BackOffice GTA' };

export default function FinderPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Client Finder"
        title="The product finds its own clients"
        lede="Signals first, pitch second, owner approval always. Hiring a bookkeeper, billing complaints in reviews, crew growth, and Jobber or QuickBooks mentions point to one pain: invoices nobody has time to chase."
        aside={<span className="chip">Demo prospects</span>}
      />
      <FinderBoard />
      <p className="table-note">
        Demo only: fictional companies, seeded signals, no scraping, no external calls, nothing sent.
        The live version uses public signals only and CASL compliant, owner-approved outreach.
      </p>
    </div>
  );
}
