import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { CaptureForm } from '@/components/capture/CaptureForm';
import { formatDate, torontoToday } from '@/lib/date';

export const metadata: Metadata = { title: 'Capture · BackOffice GTA' };
export const dynamic = 'force-dynamic';

export default function CapturePage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Money · Capture"
        title="Photo invoice capture"
        lede="Photograph a paper invoice, check the details on the paper, and save a clean entry. You confirm every field. Nothing is read from the photo automatically."
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatDate(torontoToday())}</span>
          </>
        }
      />

      <CaptureForm />
    </div>
  );
}
