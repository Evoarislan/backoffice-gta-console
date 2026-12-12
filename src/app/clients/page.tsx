import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { ClientTable } from '@/components/clients/ClientTable';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getDataset } from '@/lib/data/repo';
import { torontoToday, formatDate } from '@/lib/date';
import { buildClientRows, buildClientSummary } from '@/lib/domain/clients';
import { formatCad, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Clients · BackOffice GTA' };
export const dynamic = 'force-dynamic';

export default async function ClientsPage() {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const rows = buildClientRows(dataset, asOf);
  const summary = buildClientSummary(rows);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Clients"
        title="Clients"
        lede={`Every customer at ${DEMO_COMPANY.name}, what they owe and how long it has been open.`}
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatDate(asOf)}</span>
          </>
        }
      />

      <section className="kpis client-kpis" aria-label="Client totals">
        <article className="kpi">
          <p className="kpi-label">Open balance</p>
          <p className="kpi-value num">{formatCad(summary.openBalance)}</p>
          <p className="kpi-sub">
            {summary.withBalance} of {rows.length} customers owe money
          </p>
        </article>

        <article className="kpi is-danger">
          <p className="kpi-label">Overdue</p>
          <p className="kpi-value num">{formatCad(summary.overdueAmount)}</p>
          <p className="kpi-sub">Past the due date right now</p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Health</p>
          <p className="kpi-value num">{summary.current}</p>
          <p className="kpi-sub">current, {summary.watch} on watch</p>
        </article>

        <article className="kpi is-danger">
          <p className="kpi-label">Overdue clients</p>
          <p className="kpi-value num">{summary.overdue}</p>
          <p className="kpi-sub">
            oldest invoice more than {30} {plural(30, 'day')} late
          </p>
        </article>
      </section>

      <ClientTable rows={rows} />

      <p className="table-note">
        Health: current means no invoice is past due. Watch means something is late by 30 days or
        less. Overdue means the oldest invoice is more than 30 days late. Open balance and overdue
        match the Money board.
      </p>
    </div>
  );
}
