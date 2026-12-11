import type { MoneyBoard } from '@/lib/domain/types';
import { formatCad } from '@/lib/format';

export function PnlCard({ board }: { board: MoneyBoard }) {
  return (
    <section className="card" aria-labelledby="pnl-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="pnl-title">
            Profit and loss
          </h2>
          <p className="card-sub">
            Cash in and cash out in {board.monthLabel}. Revenue counts payments received.
          </p>
        </div>
      </div>

      <div className="pnl-grid">
        <div className="pnl-col">
          <h3>Revenue by category</h3>
          {board.pnl.revenue.map((entry) => (
            <div className="pnl-row" key={entry.category}>
              <span>{entry.category}</span>
              <strong className="num">{formatCad(entry.total)}</strong>
            </div>
          ))}
          <div className="pnl-total">
            <span>Total revenue</span>
            <strong className="num">{formatCad(board.pnl.revenueTotal)}</strong>
          </div>
        </div>

        <div className="pnl-col">
          <h3>Expenses by category</h3>
          {board.pnl.expenses.map((entry) => (
            <div className="pnl-row" key={entry.category}>
              <span>{entry.category}</span>
              <strong className="num">{formatCad(entry.total)}</strong>
            </div>
          ))}
          <div className="pnl-total">
            <span>Total expenses</span>
            <strong className="num">{formatCad(board.pnl.expenseTotal)}</strong>
          </div>
        </div>

        <div className="pnl-net">
          <div>
            <p className="kpi-label">Net this month</p>
            <p className="pnl-net-value num">{formatCad(board.pnl.net)}</p>
          </div>
          <p className="pnl-net-note">Revenue less expenses, {board.monthLabel}.</p>
        </div>
      </div>
    </section>
  );
}
