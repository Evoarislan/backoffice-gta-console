import type { ChaseEvent, ChaseStatus, Customer, Invoice } from '@/lib/domain/types';
import {
  CHANNEL_LABEL,
  CHANNEL_NOTE,
  RUNG_LABEL,
  TEXT_LIMIT,
  channelFor,
} from '@/lib/domain/queue';
import { formatCad, plural } from '@/lib/format';
import { draftTierRationale, tierForQueueChannel } from '@/lib/channels/strategy';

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
  const channel = channelFor(draft.rung);
  const channelLabel = CHANNEL_LABEL[channel];
  const bodyLength = draft.body.length;

  return (
    <article
      className={`draft draft-${draft.status} draft-channel-${channel}`}
      aria-label={`${channelLabel} draft for ${invoice.number}`}
    >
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
          <span className={`pill channel-tag channel-${channel}`}>{channelLabel}</span>
          <span className="pill rung-tag">{tierForQueueChannel(channel).tier} tier</span>
          <span className="pill rung-tag">Rung {draft.rung}</span>
          <span className="draft-rung-name">{RUNG_LABEL[draft.rung]}</span>
          <span className={`status status-${draft.status}`}>{STATUS_LABEL[draft.status]}</span>
        </div>
      </header>

      <div className={`draft-mail draft-mail-${channel}`}>
        {channel === 'email' ? <p className="draft-subject">{draft.subject}</p> : null}
        {channel === 'text' ? (
          <p className="draft-channel-line">
            To {customer.contactName} at {customer.phone}
          </p>
        ) : null}
        {channel === 'call' ? (
          <p className="draft-channel-line">Script for {customer.contactName} at {customer.phone}</p>
        ) : null}
        <p className="draft-body">{draft.body}</p>
        <p className="draft-channel-note">
          {draftTierRationale({ channel, daysOverdue, amount: invoice.amount, customerName: customer.name })}
        </p>
        <p className="draft-channel-note">
          {CHANNEL_NOTE[channel]}
          {channel === 'text'
            ? ` ${bodyLength} of ${TEXT_LIMIT} characters.`
            : null}
        </p>
      </div>

      <footer className="draft-foot">
        <span className="draft-by">
          Drafted by {draft.createdBy}.{' '}
          {isDrafted ? 'Nothing sends or calls without your yes.' : null}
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
                {channel === 'call' ? 'Approve call script' : 'Approve'}
              </button>
            </form>
          </div>
        ) : null}
      </footer>
    </article>
  );
}
