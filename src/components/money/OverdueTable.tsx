import { LADDER } from '@/lib/domain/money';
import { CHANNEL_WORD, RUNG_CHANNEL } from '@/lib/domain/queue';
import type { MoneyBoard, NextRung } from '@/lib/domain/types';
import { formatCad, plural } from '@/lib/format';

function rungPill(next: NextRung): { className: string; text: string } {
  if (next.state === 'late') {
    const days = Math.abs(next.dueInDays);
    return { className: 'pill late', text: `${days} ${plural(days, 'day')} late` };
  }
  if (next.state === 'today') {
    return { className: 'pill today', text: 'due today' };
  }
  return { className: 'pill upcoming', text: `in ${next.dueInDays} ${plural(next.dueInDays, 'day')}` };
}

export function OverdueTable({ board }: { board: MoneyBoard }) {
  const ladderLine = LADDER.map(
    (rung) => `rung ${rung.rung} ${CHANNEL_WORD[RUNG_CHANNEL[rung.rung]]} at ${rung.triggerDay} days`,
  ).join(', ');

  return (
    <section className="card" aria-labelledby="overdue-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="overdue-title">
            Overdue invoices
          </h2>
          <p className="card-sub">Oldest first. The next ladder rung tells you what to send.</p>
        </div>
        <p className="card-aside">
          <strong className="num">{formatCad(board.overdue.total)}</strong> across{' '}
          {board.overdue.count} {plural(board.overdue.count, 'invoice')}
        </p>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Customer</th>
              <th scope="col">Invoice</th>
              <th scope="col" className="right">
                Amount
              </th>
              <th scope="col" className="right">
                Days overdue
              </th>
              <th scope="col">Next rung due</th>
            </tr>
          </thead>
          <tbody>
            {board.overdueRows.map((row) => (
              <tr key={row.invoiceId}>
                <td>
                  <div className="customer-name">{row.customerName}</div>
                  <div className="customer-area">{row.customerArea}</div>
                </td>
                <td>
                  <span className="invoice-number">{row.number}</span>
                </td>
                <td className="right">
                  <span className="amount">{formatCad(row.amount)}</span>
                </td>
                <td className="right">
                  <span className="days">
                    {row.daysOverdue} <small>days</small>
                  </span>
                </td>
                <td>
                  {row.nextRung ? (
                    <div className="rung">
                      <span className="rung-name">
                        Rung {row.nextRung.rung}, <b>{row.nextRung.label.toLowerCase()}</b>
                      </span>
                      <span className={rungPill(row.nextRung).className}>
                        {rungPill(row.nextRung).text}
                      </span>
                    </div>
                  ) : (
                    <span className="pill done">Ladder complete</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="tfoot">
        <span>
          {board.overdue.count} {plural(board.overdue.count, 'invoice')} past due, oldest{' '}
          {board.overdue.oldestDays} days
        </span>
        <span>
          Total overdue <strong className="num">{formatCad(board.overdue.total)}</strong>
        </span>
      </div>
      <p className="table-note">
        Ladder: {ladderLine}. Every step needs your yes before it goes out.
      </p>
    </section>
  );
}
