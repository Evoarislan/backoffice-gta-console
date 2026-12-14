import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { CrmBoard } from '@/components/crm/CrmBoard';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getDataset } from '@/lib/data/repo';
import { getQueueView } from '@/lib/data/queue-store';
import { formatDate, torontoToday } from '@/lib/date';
import { buildCrmContacts, crmTotals } from '@/lib/domain/crm';
import { formatCad, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'CRM · BackOffice GTA' };
export const dynamic = 'force-dynamic';

export default async function CrmPage() {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const queue = await getQueueView();
  const contacts = buildCrmContacts({ dataset, asOf, audit: queue.audit });
  const totals = crmTotals(contacts);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Clients"
        title="Customers"
        lede={`Every customer at ${DEMO_COMPANY.name}: what they owe, when you last spoke and what comes next.`}
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatDate(asOf)}</span>
          </>
        }
      />

      <section className="kpis client-kpis" aria-label="Customer totals">
        <article className="kpi">
          <p className="kpi-label">Open balance</p>
          <p className="kpi-value num">{formatCad(totals.openBalance)}</p>
          <p className="kpi-sub">
            {contacts.filter((contact) => contact.openBalance > 0).length} of {contacts.length}{' '}
            customers owe money
          </p>
        </article>

        <article className="kpi is-danger">
          <p className="kpi-label">Overdue</p>
          <p className="kpi-value num">{formatCad(totals.overdueAmount)}</p>
          <p className="kpi-sub">Past the due date right now</p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Customers</p>
          <p className="kpi-value num">{contacts.length}</p>
          <p className="kpi-sub">
            {totals.current} current, {totals.watch} on watch, {totals.overdue} overdue
          </p>
        </article>
      </section>

      <CrmBoard contacts={contacts} />

      <p className="table-note">
        Open balance and overdue match the Money board. Health: current means no invoice is past
        due, watch means the oldest late invoice is 30 {plural(30, 'day')} late or less, overdue
        means it is later than that. Chase history is read from the audit log. Notes are a demo
        aid, saved in this browser only.
      </p>
    </div>
  );
}
