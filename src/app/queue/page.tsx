import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { AuditLog } from '@/components/queue/AuditLog';
import { DraftCard } from '@/components/queue/DraftCard';
import { getQueueView } from '@/lib/data/queue-store';
import { daysBetween, formatDate, formatTimestamp } from '@/lib/date';
import { plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Queue · BackOffice GTA' };
export const dynamic = 'force-dynamic';

function StatusLine({ label, value }: { label: string; value: string }) {
  return (
    <span>
      {label} <strong>{value}</strong>
    </span>
  );
}

export default async function QueuePage() {
  const { asOf, dataset, drafts, audit, lastRun } = await getQueueView();

  const invoiceById = new Map(dataset.invoices.map((invoice) => [invoice.id, invoice]));
  const customerById = new Map(dataset.customers.map((customer) => [customer.id, customer]));

  const pending = drafts.filter((draft) => draft.status === 'drafted');
  const decided = drafts.filter((draft) => draft.status !== 'drafted');

  const runLabel = lastRun
    ? `${formatTimestamp(lastRun.at)} · ${lastRun.created} ${plural(lastRun.created, 'draft')} created`
    : 'Not run yet this session';

  return (
    <div className="page">
      <PageHeader
        eyebrow="Chase"
        title="Approval queue"
        lede="Chase messages the agent drafted and wants you to sign off. Each rung has its own channel: email, then a text message, then a phone call script. Approve or reject each one. Nothing sends or calls by itself."
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>{pending.length} waiting</span>
            <span>As of {formatDate(asOf)}</span>
          </>
        }
      />

      <section className="gate-note" aria-label="Approval gate">
        <span className="gate-badge">Gate</span>
        <p>
          Nothing sends or calls without a human yes. A draft can only move to sent after you approve it. There
          is no bulk approve and no send path for a drafted or rejected item. Rung 1 is an email, rung 2 a
          text message, rung 3 a call script the owner reads on the call.
        </p>
      </section>

      <section className="card run-card" aria-label="Nightly agent run">
        <div className="run-main">
          <div>
            <h2 className="card-title">Nightly agents</h2>
            <p className="card-sub">
              Re-checks the chase ladder, drafts anything newly due and logs the run. This build
              simulates the run on this machine. Production runs the Chaser agent in a Sandcovery
              sandbox.
            </p>
          </div>
          <form action="/queue/run" method="post">
            <button type="submit" className="btn btn-run">
              Run nightly agents
            </button>
          </form>
        </div>
        <div className="run-meta">
          <StatusLine label="Last run" value={runLabel} />
          <StatusLine
            label="Overdue checked"
            value={`${dataset.invoices.filter((invoice) => invoice.status === 'overdue').length} invoices`}
          />
          <span className="run-sim">Simulated locally</span>
        </div>
      </section>

      <section className="queue-section" aria-labelledby="waiting-title">
        <div className="section-head">
          <h2 className="section-title" id="waiting-title">
            Waiting for approval
          </h2>
          <p className="section-sub">
            {pending.length} {plural(pending.length, 'draft')} ready to review, oldest invoice first.
          </p>
        </div>

        {pending.length === 0 ? (
          <section className="card empty">
            <p className="empty-title">Nothing waiting.</p>
            <p className="empty-body">
              Every draft has a decision. Run the nightly agents to check the ladder again.
            </p>
          </section>
        ) : (
          <div className="draft-list">
            {pending.map((draft) => {
              const invoice = invoiceById.get(draft.invoiceId);
              const customer = invoice ? customerById.get(invoice.customerId) : undefined;
              if (!invoice || !customer) return null;
              return (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  invoice={invoice}
                  customer={customer}
                  daysOverdue={daysBetween(asOf, invoice.dueDate)}
                />
              );
            })}
          </div>
        )}
      </section>

      {decided.length > 0 ? (
        <section className="queue-section" aria-labelledby="decided-title">
          <div className="section-head">
            <h2 className="section-title" id="decided-title">
              Handled
            </h2>
            <p className="section-sub">
              {decided.length} {plural(decided.length, 'draft')} with a decision. Approved drafts wait
              for the sender. Rejected drafts will not send.
            </p>
          </div>

          <div className="draft-list">
            {decided.map((draft) => {
              const invoice = invoiceById.get(draft.invoiceId);
              const customer = invoice ? customerById.get(invoice.customerId) : undefined;
              if (!invoice || !customer) return null;
              return (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  invoice={invoice}
                  customer={customer}
                  daysOverdue={daysBetween(asOf, invoice.dueDate)}
                />
              );
            })}
          </div>
        </section>
      ) : null}

      <AuditLog entries={audit} />
    </div>
  );
}
