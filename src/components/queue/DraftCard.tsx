import type { ChaseEvent, ChaseStatus, Customer, Invoice } from '@/lib/domain/types';
import { RUNG_LABEL } from '@/lib/domain/queue';
import { formatCad, plural } from '@/lib/format';

const STATUS_LABEL: Record<ChaseStatus, string> = {
  drafted: 'Waiting for you',
  approved: 'Approved, not sent',
  rejected: 'Rejected',
  sent: 'Sent',
};

export function DraftCard({
  draft,
  invoice,
  customer,
  daysOverdue,
}: {
  draft: ChaseEvent;
  invoice: Invoice;
  customer: Customer;
  daysOverdue: number;
}) {
  const isDrafted = draft.status === 'drafted';

  return (
    <article className={`draft draft-${draft.status}`} aria-label={`Draft for ${invoice.number}`}>
      <header className="draft-head">
        <div className="draft-who">
          <h3 className="draft-customer">{customer.name}</h3>
          <p className="draft-meta">
            <span className="invoice-number">{invoice.number}</span>
            <span className="draft-dot" aria-hidden="true">
              ·
            </span>
            <span className="num">{formatCad(invoice.amount)}</span>
            <span className="draft-dot" aria-hidden="true">
              ·
            </span>
            <span className="num">
              {daysOverdue} {plural(daysOverdue, 'day')} overdue
            </span>
          </p>
        </div>
        <div className="draft-tags">
          <span className="pill rung-tag">Rung {draft.rung}</span>
          <span className="draft-rung-name">{RUNG_LABEL[draft.rung]}</span>
          <span className={`status status-${draft.status}`}>{STATUS_LABEL[draft.status]}</span>
        </div>
      </header>

      <div className="draft-mail">
        <p className="draft-subject">{draft.subject}</p>
        <p className="draft-body">{draft.body}</p>
      </div>

      <footer className="draft-foot">
        <span className="draft-by">
          Drafted by {draft.createdBy}. {isDrafted ? 'Nothing sends without your yes.' : null}
        </span>
        {isDrafted ? (
          <div className="draft-actions">
            <form action="/queue/reject" method="post">
              <input type="hidden" name="draftId" value={draft.id} />
              <button type="submit" className="btn btn-quiet">
                Reject
              </button>
            </form>
            <form action="/queue/approve" method="post">
              <input type="hidden" name="draftId" value={draft.id} />
              <button type="submit" className="btn btn-approve">
                Approve
              </button>
            </form>
          </div>
        ) : null}
      </footer>
    </article>
  );
}
