import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = { title: 'Pipeline · BackOffice GTA' };

export default function PipelinePage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Pipeline"
        title="Job pipeline"
        lede="Leads, quotes, scheduled work and jobs that are done but not yet invoiced."
      />

      <section className="card placeholder">
        <h2 className="placeholder-title">This screen is next in the build</h2>
        <p className="placeholder-body">
          The board will move jobs through each stage and turn completed work into an invoice.
        </p>
      </section>
    </div>
  );
}
