import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = { title: 'Reports · BackOffice GTA' };

export default function ReportsPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Reports"
        title="Reports"
        lede="Month by month numbers you can hand to your accountant."
      />

      <section className="card placeholder">
        <h2 className="placeholder-title">This screen is next in the build</h2>
        <p className="placeholder-body">
          Revenue, collections, aged receivables and chase results, ready to export.
        </p>
      </section>
    </div>
  );
}
