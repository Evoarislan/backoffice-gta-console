import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = { title: 'Clients · BackOffice GTA' };

export default function ClientsPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Clients"
        title="Clients"
        lede="Every customer, what they owe, and how they pay."
      />

      <section className="card placeholder">
        <h2 className="placeholder-title">This screen is next in the build</h2>
        <p className="placeholder-body">
          Client records, contact details and invoice history for the demo company will live here.
        </p>
      </section>
    </div>
  );
}
