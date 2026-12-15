import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { JudgeTrigger } from '@/components/voice/JudgeTrigger';

export const metadata: Metadata = { title: 'Try the live call · BackOffice GTA' };
export const dynamic = 'force-dynamic';

export default function JudgePage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Voice Chaser · Live demo"
        title="A reminder with a call to action"
        lede="BackOffice GTA chases overdue invoices for trades companies inside the tools they already run. This is the voice step: owner-approved, AI-disclosed, no money taken on the call, every outcome written back to the audit log and CRM."
      />
      <JudgeTrigger />
      <p className="table-note">
        Prefer no phone call? Run the simulated version at <a href="/voice">/voice</a>, same
        script, same outcomes, in your browser.
      </p>
    </div>
  );
}
