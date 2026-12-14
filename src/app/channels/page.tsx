import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { ChannelSequence, ChannelTierList } from '@/components/channels/ChannelStrategy';
import styles from '@/components/channels/channels.module.css';
import { recommendNextChannel } from '@/lib/channels/strategy';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getDataset } from '@/lib/data/repo';
import { daysBetween, formatDate, torontoToday } from '@/lib/date';
import { formatCad } from '@/lib/format';

export const metadata: Metadata = { title: 'Channels · BackOffice GTA' };
export const dynamic = 'force-dynamic';

const BADGE_BG: Record<string, string> = { S: '#15803d', A: '#2563eb', B: '#d97706', C: '#6b7280' };

export default async function ChannelsPage() {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const customers = new Map(dataset.customers.map((c) => [c.id, c]));
  const overdue = dataset.invoices
    .filter((invoice) => invoice.status === 'overdue')
    .sort((a, b) => daysBetween(asOf, b.dueDate) - daysBetween(asOf, a.dueDate));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Chase · Channels"
        title="Right channel, right day"
        lede="The product is built around response data: email the invoice, text the pay link, voice call at day 21 to 45. Every recommendation below is per invoice, by age, amount, and customer type. Owner approves every send and call."
        aside={<><span className="chip">Demo company</span><span>As of {formatDate(asOf)}</span></>}
      />

      <ChannelTierList />
      <ChannelSequence />

      <section className="card" aria-labelledby="channel-next-title">
        <h2 className="card-title" id="channel-next-title">Recommended next channel, per overdue invoice</h2>
        <p className="card-sub">
          {DEMO_COMPANY.name}, {DEMO_COMPANY.trade}. Plumbing and HVAC residential leads with text,
          electrical and commercial with email plus call, roofing and large tickets with a call.
        </p>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr><th>Invoice</th><th>Customer</th><th>Amount</th><th>Overdue</th><th>Next channel</th><th>Why</th></tr>
            </thead>
            <tbody>
              {overdue.map((invoice) => {
                const customer = customers.get(invoice.customerId);
                if (!customer) return null;
                const days = daysBetween(asOf, invoice.dueDate);
                const rec = recommendNextChannel({
                  daysOverdue: days, amount: invoice.amount,
                  customerName: customer.name, trade: DEMO_COMPANY.trade,
                });
                return (
                  <tr key={invoice.id}>
                    <td>{invoice.number}</td>
                    <td>{customer.name}<br /><small>{rec.kind}</small></td>
                    <td>{formatCad(invoice.amount)}</td>
                    <td>{days} days</td>
                    <td>
                      <span className={styles.pill} style={{ background: BADGE_BG[rec.tier] }}>
                        {rec.tier} · {rec.label}
                      </span>
                      <br /><small>{rec.timing}</small>
                    </td>
                    <td>{rec.rationale}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="table-note">
          Drafts waiting in the <Link href="/queue">approval queue</Link> carry the same tier rationale.
          Voice calls run from <Link href="/voice">Voice Chaser</Link> after owner approval.
        </p>
      </section>
    </div>
  );
}
