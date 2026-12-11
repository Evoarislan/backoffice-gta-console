import type { AuditEntry } from '@/lib/domain/types';
import { formatTimestamp } from '@/lib/date';

const ACTION_LABEL: Record<string, string> = {
  'chase.sent': 'Chase sent',
  'chase.approved': 'Draft approved',
  'chase.rejected': 'Draft rejected',
  'agent.run': 'Agent run',
};

export function AuditLog({ entries }: { entries: AuditEntry[] }) {
  return (
    <section className="card" aria-labelledby="audit-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="audit-title">
            Audit log
          </h2>
          <p className="card-sub">Every approval, rejection, send and agent run, newest first.</p>
        </div>
        <p className="card-aside">
          <strong className="num">{entries.length}</strong> entries
        </p>
      </div>

      <div className="table-wrap">
        <table className="audit-table">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Actor</th>
              <th scope="col">Action</th>
              <th scope="col">Target</th>
              <th scope="col">Detail</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="audit-time">{formatTimestamp(entry.at)}</td>
                <td>{entry.actor}</td>
                <td>
                  <span className={`audit-action action-${entry.action.replace('.', '-')}`}>
                    {ACTION_LABEL[entry.action] ?? entry.action}
                  </span>
                </td>
                <td>
                  <span className="invoice-number">{entry.targetId}</span>
                </td>
                <td className="audit-detail">{entry.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
