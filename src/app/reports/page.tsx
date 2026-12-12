import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { PrintButton } from '@/components/reports/PrintButton';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getQueueView } from '@/lib/data/queue-store';
import { buildMoneyBoard } from '@/lib/domain/money';
import { formatDate } from '@/lib/date';
import { formatCad, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Reports · BackOffice GTA' };
export const dynamic = 'force-dynamic';

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="report-stat">
      <p className="kpi-label">{label}</p>
      <p className="report-value num">{value}</p>
      <p className="report-sub">{sub}</p>
    </div>
  );
}

export default async function ReportsPage() {
  const { asOf, dataset, drafts } = await getQueueView();

  const board = buildMoneyBoard({
    asOf,
    invoices: dataset.invoices,
    payments: dataset.payments,
    expenses: dataset.expenses,
    chaseEvents: dataset.chaseEvents,
    customerNames: new Map(dataset.customers.map((customer) => [customer.id, customer])),
  });

  const created = drafts.length;
  const approved = drafts.filter((draft) => draft.status === 'approved').length;
  const rejected = drafts.filter((draft) => draft.status === 'rejected').length;
  const sent =
    dataset.chaseEvents.filter((event) => event.status === 'sent').length +
    drafts.filter((draft) => draft.status === 'sent').length;

  const lateBuckets = board.aging.filter((bucket) => bucket.key !== 'current');

  return (
    <div className="page report-page">
      <PageHeader
        eyebrow="Reports"
        title="Weekly owner report"
        lede={`One page for the owner of ${DEMO_COMPANY.name}. Collections, receivables, profit and chase activity, ready to print.`}
        aside={
          <>
            <span className="chip">Demo company</span>
            <PrintButton />
          </>
        }
      />

      <section className="card report-sheet" aria-labelledby="report-title">
        <header className="report-head">
          <div>
            <h2 className="report-company" id="report-title">
              {DEMO_COMPANY.name}
            </h2>
            <p className="report-line">
              {DEMO_COMPANY.city}, Ontario · {DEMO_COMPANY.trade} · Prepared for{' '}
              {DEMO_COMPANY.ownerName}
            </p>
          </div>
          <div className="report-dates">
            <span>
              <strong>Week ending</strong> {formatDate(asOf)}
            </span>
            <span>
              <strong>Month to date</strong> {board.monthLabel}
            </span>
          </div>
        </header>

        <div className="report-section">
          <h3 className="report-heading">Cash and receivables</h3>
          <div className="report-grid">
            <Stat
              label="Collected this month"
              value={formatCad(board.collected.total)}
              sub={`${board.collected.count} payments in ${board.monthLabel}`}
            />
            <Stat
              label="Outstanding"
              value={formatCad(board.outstanding.total)}
              sub={`${board.outstanding.count} open invoices`}
            />
            <Stat
              label="Overdue"
              value={formatCad(board.overdue.total)}
              sub={`${board.overdue.count} invoices past due`}
            />
            <Stat
              label="Oldest overdue"
              value={`${board.overdue.oldestDays} days`}
              sub={board.overdueRows[0]?.number ?? 'Nothing past due'}
            />
          </div>
        </div>

        <div className="report-section">
          <h3 className="report-heading">Receivables aging</h3>
          <table className="report-table">
            <thead>
              <tr>
                <th scope="col">Bucket</th>
                <th scope="col" className="right">
                  Invoices
                </th>
                <th scope="col" className="right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {board.aging.map((bucket) => (
                <tr key={bucket.key}>
                  <td>{bucket.key === 'current' ? 'Current, not due yet' : bucket.label}</td>
                  <td className="right num">{bucket.count}</td>
                  <td className="right amount">{formatCad(bucket.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total open</td>
                <td className="right num">{board.outstanding.count}</td>
                <td className="right amount">{formatCad(board.outstanding.total)}</td>
              </tr>
            </tfoot>
          </table>
          <p className="report-note">
            Overdue buckets: {lateBuckets.map((bucket) => bucket.count).join(' / ')} invoices across
            1 to 30, 31 to 60, 61 to 90 and 90 plus days.
          </p>
        </div>

        <div className="report-section">
          <h3 className="report-heading">Profit and loss, {board.monthLabel}</h3>
          <table className="report-table">
            <tbody>
              <tr>
                <td>Revenue, payments received</td>
                <td className="right amount">{formatCad(board.pnl.revenueTotal)}</td>
              </tr>
              <tr>
                <td>Expenses, parts, fuel, labour and overhead</td>
                <td className="right amount">{formatCad(board.pnl.expenseTotal)}</td>
              </tr>
              <tr className="report-total">
                <td>Net</td>
                <td className="right amount">{formatCad(board.pnl.net)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="report-section">
          <h3 className="report-heading">Chase activity this week</h3>
          <div className="report-grid report-grid-4">
            <Stat
              label="Drafts created"
              value={String(created)}
              sub="by the nightly agent"
            />
            <Stat
              label="Approved"
              value={String(approved)}
              sub={`${plural(approved, 'draft')} with a human yes`}
            />
            <Stat
              label="Rejected"
              value={String(rejected)}
              sub="will not send"
            />
            <Stat label="Sent" value={String(sent)} sub="chase drafts sent after approval" />
          </div>
          <p className="report-note">
            Every send needs an approval first. Drafts are checked against the ladder at 7, 21 and 45
            days past the due date.
          </p>
        </div>

        <div className="report-section pilot">
          <div>
            <h3 className="report-heading">Pilot offer</h3>
            <p className="pilot-line">
              <strong>$350</strong> for a 30-day pilot. Then <strong>$650</strong> a month, cancel any
              time.
            </p>
            <p className="report-note">
              The pilot covers invoicing, the approval queue and the chase ladder for one company.
              No setup fee and no contract.
            </p>
          </div>
          <span className="pilot-tag">Offer</span>
        </div>

        <footer className="report-foot">
          <span>
            {DEMO_COMPANY.name} · weekly owner report · prepared by BackOffice GTA
          </span>
          <span>Demo data, figures are month to date.</span>
        </footer>
      </section>
    </div>
  );
}
