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
        },
      ];
    });

  return (
    <div className="page">
      <PageHeader
        eyebrow="Voice Chaser"
        title="Owner-approved reminder calls"
        lede="Pick an overdue invoice, approve the call, and hear exactly what the customer hears. The AI assistant says who it is, offers a pay link by text, a promise date, or a dispute for the owner to review. No money is taken on the call."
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
        This version runs a simulated call in the browser with your device voice, so it
        costs nothing and dials nobody. The Twilio-ready endpoints live at /api/voice/twiml and /api/voice/relay
        and use the same script. Live calling turns on only with promo credits and the
        owner approving each call.
      </p>
    </div>
  );
}
