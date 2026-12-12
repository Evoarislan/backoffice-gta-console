import { HEALTH_LABEL, type ClientRow } from '@/lib/domain/clients';
import { formatCad } from '@/lib/format';

export function ClientTable({ rows }: { rows: ClientRow[] }) {
  if (rows.length === 0) {
    return (
      <section className="card empty">
        <p className="empty-title">No clients yet.</p>
        <p className="empty-body">
          Seeded customers will appear here with their open balance and overdue amount.
        </p>
      </section>
    );
  }

  return (
    <section className="card" aria-labelledby="clients-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="clients-title">
            All clients
          </h2>
          <p className="card-sub">Worst overdue first. Health uses the oldest unpaid invoice.</p>
        </div>
        <p className="card-aside">
          <strong className="num">{rows.length}</strong> customers
        </p>
      </div>

      <div className="table-wrap">
        <table className="client-table">
          <thead>
            <tr>
              <th scope="col">Customer</th>
              <th scope="col">City</th>
              <th scope="col" className="right">
                Open balance
              </th>
              <th scope="col" className="right">
                Overdue
              </th>
              <th scope="col" className="right">
                Oldest invoice
              </th>
              <th scope="col">Health</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <div className="customer-name">{row.name}</div>
                  <div className="customer-area">{row.contactName}</div>
                </td>
                <td className="client-city">{row.area}</td>
                <td className="right">
                  {row.openBalance > 0 ? (
                    <span className="amount">{formatCad(row.openBalance)}</span>
                  ) : (
                    <span className="muted-cell">Nothing open</span>
                  )}
                </td>
                <td className="right">
                  {row.overdueAmount > 0 ? (
                    <span className="days">{formatCad(row.overdueAmount)}</span>
                  ) : (
                    <span className="muted-cell">None</span>
                  )}
                </td>
                <td className="right">
                  {row.openCount === 0 ? (
                    <span className="muted-cell">No open invoice</span>
                  ) : row.oldestDays === null ? (
                    <span className="muted-cell">Not due yet</span>
                  ) : (
                    <span className="days">
                      {row.oldestDays} <small>days</small>
                    </span>
                  )}
                </td>
                <td>
                  <span className={`health health-${row.health}`}>{HEALTH_LABEL[row.health]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="tfoot">
        <span>Totals for every customer on this list.</span>
        <span>
          Open <strong className="num">{formatCad(rows.reduce((sum, row) => sum + row.openBalance, 0))}</strong>
          {' · '}
          Overdue{' '}
          <strong className="num">
            {formatCad(rows.reduce((sum, row) => sum + row.overdueAmount, 0))}
          </strong>
        </span>
      </div>
    </section>
  );
}
