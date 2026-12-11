import type { MoneyBoard } from '@/lib/domain/types';
import { formatCad, plural } from '@/lib/format';

export function AgingCard({ board }: { board: MoneyBoard }) {
  const largest = Math.max(...board.aging.map((bucket) => bucket.total), 1);

  return (
    <section className="card" aria-labelledby="aging-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="aging-title">
            AR aging
          </h2>
          <p className="card-sub">Open invoices grouped by how far past the due date they are.</p>
        </div>
        <p className="card-aside">
          Total open <strong className="num">{formatCad(board.outstanding.total)}</strong>
        </p>
      </div>

      <div className="aging-grid">
        {board.aging.map((bucket) => {
          const late = bucket.key !== 'current';
          return (
            <div
              key={bucket.key}
              className={`aging-cell ${late ? 'is-late' : 'is-current'}`}
            >
              <p className="aging-label">{bucket.label}</p>
              <p className="aging-total num">{formatCad(bucket.total)}</p>
              <p className="aging-count num">
                {bucket.count} {plural(bucket.count, 'invoice')}
              </p>
              <div className="aging-bar" aria-hidden="true">
                <span style={{ width: `${Math.max((bucket.total / largest) * 100, 1.5)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
