import type { MoneyBoard } from '@/lib/domain/types';
import { formatCad } from '@/lib/format';

type CashBar = {
  key: string;
  label: string;
  hint: string;
  total: number;
  tone: string;
};

export function CashChart({ board }: { board: MoneyBoard }) {
  const bars: CashBar[] = [
    {
      key: 'collected',
      label: 'Collected',
      hint: 'this month',
      total: board.collected.total,
      tone: 'is-collected',
    },
    {
      key: 'outstanding',
      label: 'Outstanding',
      hint: 'open invoices',
      total: board.outstanding.total,
      tone: 'is-outstanding',
    },
    {
      key: 'overdue',
      label: 'Overdue',
      hint: 'past due',
      total: board.overdue.total,
      tone: 'is-overdue',
    },
  ];

  const tallest = Math.max(...bars.map((bar) => bar.total), 1);
  const weekTallest = Math.max(...board.collectedByWeek.map((week) => week.total), 1);

  return (
    <section className="card" aria-labelledby="cash-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="cash-title">
            Cash flow
          </h2>
          <p className="card-sub">
            Collected, still owed and past due, all in Canadian dollars (CAD).
          </p>
        </div>
        <p className="card-aside">
          Net position <strong className="num">{formatCad(board.collected.total)} in</strong>,{' '}
          <strong className="num">{formatCad(board.outstanding.total)} owed</strong>
        </p>
      </div>

      <div className="cash-split">
        <div className="cash-block">
          <h3 className="chart-title">Money this month</h3>
          <div
            className="bar-chart"
            role="group"
            aria-label="Collected, outstanding and overdue, in Canadian dollars"
          >
            {bars.map((bar) => (
              <div className={`bar-col ${bar.tone}`} key={bar.key}>
                <p className="bar-value num">{formatCad(bar.total)}</p>
                <div className="bar-track" aria-hidden="true">
                  <span
                    className="bar-fill"
                    style={{ height: `${Math.max((bar.total / tallest) * 100, 2)}%` }}
                  />
                </div>
                <p className="bar-label">{bar.label}</p>
                <p className="bar-hint">{bar.hint}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="cash-block">
          <h3 className="chart-title">Collected by week</h3>
          <div
            className="bar-chart is-weekly"
            role="group"
            aria-label="Payments collected each week of this month, in Canadian dollars"
          >
            {board.collectedByWeek.map((week) => (
              <div className="bar-col is-week" key={week.label}>
                <p className="bar-value num">{formatCad(week.total)}</p>
                <div className="bar-track" aria-hidden="true">
                  <span
                    className="bar-fill"
                    style={{ height: `${Math.max((week.total / weekTallest) * 100, 2)}%` }}
                  />
                </div>
                <p className="bar-label">{week.label}</p>
              </div>
            ))}
          </div>
          <p className="chart-note">
            Payments received in {board.monthLabel}, grouped by week of the month. The last week is
            still in progress.
          </p>
        </div>
      </div>
    </section>
  );
}
