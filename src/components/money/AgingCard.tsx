import type { AgingBucket, MoneyBoard } from '@/lib/domain/types';
import { formatCad, plural } from '@/lib/format';

const SEGMENT_COLOUR: Record<AgingBucket['key'], string> = {
  current: '#1a6b4a',
  d1_30: '#b5892f',
  d31_60: '#c2703a',
  d61_90: '#ae4a28',
  d90_plus: '#8f2413',
};

const RADIUS = 70;
const STROKE = 24;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3;

export function AgingCard({ board }: { board: MoneyBoard }) {
  const total = board.aging.reduce((sum, bucket) => sum + bucket.total, 0);
  let offset = 0;

  const segments = board.aging
    .filter((bucket) => bucket.total > 0)
    .map((bucket) => {
      const share = total > 0 ? bucket.total / total : 0;
      const length = Math.max(share * CIRCUMFERENCE - GAP, 1);
      const segment = { bucket, length, offset };
      offset += share * CIRCUMFERENCE;
      return segment;
    });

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

      <div className="aging-split">
        <div className="donut-wrap">
          <svg
            className="donut"
            viewBox="0 0 180 180"
            role="img"
            aria-label={`Aging of ${formatCad(total)} in open invoices across five age bands`}
          >
            <circle
              className="donut-track"
              cx="90"
              cy="90"
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
            />
            {segments.map(({ bucket, length, offset: start }) => (
              <circle
                key={bucket.key}
                cx="90"
                cy="90"
                r={RADIUS}
                fill="none"
                stroke={SEGMENT_COLOUR[bucket.key]}
                strokeWidth={STROKE}
                strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                strokeDashoffset={-start}
                strokeLinecap="butt"
                transform="rotate(-90 90 90)"
              />
            ))}
          </svg>
          <div className="donut-centre" aria-hidden="true">
            <span className="donut-centre-label">Open</span>
            <strong className="num">{formatCad(total)}</strong>
            <span className="donut-centre-note">
              {board.outstanding.count} {plural(board.outstanding.count, 'invoice')}
            </span>
          </div>
        </div>

        <ul className="donut-legend">
          {board.aging.map((bucket) => {
            const share = total > 0 ? Math.round((bucket.total / total) * 100) : 0;
            return (
              <li key={bucket.key} className="legend-row">
                <span
                  className="legend-swatch"
                  style={{ background: SEGMENT_COLOUR[bucket.key] }}
                  aria-hidden="true"
                />
                <span className="legend-label">{bucket.label}</span>
                <span className="legend-total num">{formatCad(bucket.total)}</span>
                <span className="legend-meta num">
                  {bucket.count} {plural(bucket.count, 'invoice')} · {share}%
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
