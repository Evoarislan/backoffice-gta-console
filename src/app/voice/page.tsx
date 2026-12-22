import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { VoiceConsole, type VoiceTarget } from '@/components/voice/VoiceConsole';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getDataset } from '@/lib/data/repo';
import { daysBetween, formatDate, torontoToday } from '@/lib/date';

export const metadata: Metadata = { title: 'Voice Chaser · BackOffice GTA' };
export const dynamic = 'force-dynamic';

export default async function VoicePage() {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const customers = new Map(dataset.customers.map((customer) => [customer.id, customer]));

  const targets: VoiceTarget[] = dataset.invoices
    .filter((invoice) => invoice.status === 'overdue')
    .sort((a, b) => daysBetween(asOf, b.dueDate) - daysBetween(asOf, a.dueDate))
    .flatMap((invoice) => {
      const customer = customers.get(invoice.customerId);
      if (!customer) return [];
      return [
        {
          invoiceId: invoice.id,
          invoiceNumber: invoice.number,
          customerId: customer.id,
          customerName: customer.name,
          contactName: customer.contactName,
          phone: customer.phone,
          amount: invoice.amount,
          daysOverdue: daysBetween(asOf, invoice.dueDate),
          issuedLabel: formatDate(invoice.issuedDate),
          dueLabel: formatDate(invoice.dueDate),
        },
      ];
    });

  return (
    <div className="page">
      <PageHeader
        eyebrow="Chase · Voice"
        title="A reminder with a call to action"
        lede="Not a sales call and not booking another call. One short reminder that ends in action: pay link by email, a promised date, or a dispute flagged to the owner. Owner approves every call, no money taken on it."
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatDate(asOf)}</span>
          </>
        }
      />

      <VoiceConsole
        targets={targets}
        companyName={DEMO_COMPANY.name}
        ownerName={DEMO_COMPANY.ownerName}
      />

      <p className="table-note">
        Voice is the escalation step. See the full channel sequence at <a href="/channels">/channels</a>. This version runs a simulated call in the browser, so it costs nothing and dials
        nobody. Pick one of the four approved voices from the drop down, preview it with the play button, and the simulated call speaks the opening in that voice with the transcript in step. The Twilio-ready endpoints live at /api/voice/twiml and /api/voice/relay
        and use the same script. Live calling turns on only with promo credits and the
        owner approving each call.
      </p>
    </div>
  );
}
