import type { MoneyBoard } from '@/lib/domain/types';
import { formatCad } from '@/lib/format';

const WIDTH = 560;
const HEIGHT = 300;
const PAD = { top: 22, right: 18, bottom: 42, left: 62 };

const COLLECTED = '#1a6b4a';
const OVERDUE = '#a3331d';

function compactTick(value: number): string {
  if (value === 0) return '$0';
  return `$${value / 1000}k`;
}

export function TrendChart({ board }: { board: MoneyBoard }) {
  const points = board.trend;
  const largest = Math.max(...points.flatMap((point) => [point.collected, point.overdue]), 1);
  const step = Math.max(Math.ceil(largest / 4 / 5000) * 5000, 5000);
  const top = step * 4;
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;

  const xAt = (index: number): number =>
    PAD.left + (points.length <= 1 ? plotWidth / 2 : (plotWidth * index) / (points.length - 1));
  const yAt = (value: number): number => PAD.top + plotHeight - (value / top) * plotHeight;

  const lineFor = (key: 'collected' | 'overdue'): string =>
    points
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${xAt(index).toFixed(1)} ${yAt(point[key]).toFixed(1)}`)
      .join(' ');

  const ticks = [0, 1, 2, 3, 4].map((index) => index * step);

  return (
    <section className="card" aria-labelledby="trend-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="trend-title">
            Week by week
          </h2>
          <p className="card-sub">
            Money collected against the amount still past due, through {board.monthLabel}.
          </p>
        </div>
        <p className="card-aside">
          Collected <strong className="num">{formatCad(board.collected.total)}</strong>
        </p>
      </div>

      <div className="trend-wrap">
        <svg
          className="trend-svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Collected rises from zero to ${formatCad(
            board.collected.total,
          )} and overdue moves from ${formatCad(points[0]?.overdue ?? 0)} to ${formatCad(
            board.overdue.total,
          )}, in Canadian dollars`}
        >
          <text className="trend-unit" x={PAD.left} y={12}>
            CAD
          </text>

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                className="trend-grid"
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={yAt(tick)}
                y2={yAt(tick)}
              />
              <text className="trend-axis" x={PAD.left - 10} y={yAt(tick) + 4} textAnchor="end">
                {compactTick(tick)}
              </text>
            </g>
          ))}

          <path className="trend-line" d={lineFor('overdue')} stroke={OVERDUE} />
          <path className="trend-line" d={lineFor('collected')} stroke={COLLECTED} />

          {points.map((point, index) => (
            <g key={point.label}>
              <circle cx={xAt(index)} cy={yAt(point.overdue)} r={4} fill={OVERDUE} />
              <circle cx={xAt(index)} cy={yAt(point.collected)} r={4} fill={COLLECTED} />
              <text className="trend-axis" x={xAt(index)} y={HEIGHT - 16} textAnchor="middle">
                {point.label}
              </text>
            </g>
          ))}
        </svg>

        <div className="trend-legend">
          <span className="trend-key">
            <i style={{ background: COLLECTED }} aria-hidden="true" />
            Collected so far
          </span>
          <span className="trend-key">
            <i style={{ background: OVERDUE }} aria-hidden="true" />
            Past due on that date
          </span>
        </div>

        <div className="trend-table-wrap">
          <table className="trend-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col" className="right">
                  Collected
                </th>
                <th scope="col" className="right">
                  Past due
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.label}>
                  <td>{point.label}</td>
                  <td className="right num">{formatCad(point.collected)}</td>
                  <td className="right num">{formatCad(point.overdue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="chart-note trend-note">
          Demo figures, not a live feed. Collected is the running total of payments recorded in{' '}
          {board.monthLabel} and ends at {formatCad(board.collected.total)}. Past due is rebuilt from
          the demo invoices as they stand today, so earlier points assume an unpaid invoice was
          also unpaid then.
        </p>
      </div>
    </section>
  );
}
