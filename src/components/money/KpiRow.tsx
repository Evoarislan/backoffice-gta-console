import type { MoneyBoard } from '@/lib/domain/types';
import { formatCad } from '@/lib/format';

export function KpiRow({ board }: { board: MoneyBoard }) {
  const oldest = board.overdueRows[0];

  return (
    <section className="kpis" aria-label="Money at a glance">
      <article className="kpi">
        <p className="kpi-label">Collected this month</p>
        <p className="kpi-value num">{formatCad(board.collected.total)}</p>
        <p className="kpi-sub">
          <strong>{board.collected.count}</strong> payments in {board.monthLabel}
        </p>
      </article>

      <article className="kpi">
        <p className="kpi-label">Outstanding</p>
        <p className="kpi-value num">{formatCad(board.outstanding.total)}</p>
        <p className="kpi-sub">
          <strong>{board.outstanding.count}</strong> open invoices
        </p>
      </article>

      <article className="kpi is-danger">
        <p className="kpi-label">Overdue</p>
        <p className="kpi-value num">{formatCad(board.overdue.total)}</p>
        <p className="kpi-sub">
          <strong>{board.overdue.count}</strong> invoices past due
        </p>
      </article>

      <article className="kpi is-danger">
        <p className="kpi-label">Oldest overdue</p>
        <p className="kpi-value num">{board.overdue.oldestDays} days</p>
        <p className="kpi-sub">
          {oldest ? (
            <>
              <strong>{oldest.number}</strong> · {formatCad(oldest.amount)}
            </>
          ) : (
            'Nothing past due'
          )}
        </p>
      </article>
    </section>
  );
}
