'use client';
import { useEffect, useMemo, useState } from 'react';
import { PROSPECTS, SIGNAL_LABEL, type Prospect } from '@/lib/finder/prospects';

type Decision = 'approved' | 'rejected';
interface AuditRow { id: string; at: string; text: string; }
const KEY = 'backoffice_finder_state';

export function FinderBoard() {
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [openId, setOpenId] = useState<string | null>(PROSPECTS[0]?.id ?? null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) { const p = JSON.parse(raw); setDecisions(p.decisions ?? {}); setAudit(p.audit ?? []); }
    } catch { /* demo storage only */ }
  }, []);

  function save(nextDecisions: Record<string, Decision>, nextAudit: AuditRow[]) {
    setDecisions(nextDecisions); setAudit(nextAudit);
    try { window.localStorage.setItem(KEY, JSON.stringify({ decisions: nextDecisions, audit: nextAudit })); } catch {}
  }
  function decide(prospect: Prospect, decision: Decision) {
    const next = { ...decisions, [prospect.id]: decision };
    const row: AuditRow = {
      id: `${prospect.id}_${Date.now()}`,
      at: new Date().toLocaleString('en-CA'),
      text: decision === 'approved'
        ? `Owner approved outreach to ${prospect.company}. Pitch moved to outreach queue. Nothing sent yet.`
        : `Owner rejected ${prospect.company}. No outreach will be sent.`,
    };
    save(next, [row, ...audit]);
  }
  function reset() { save({}, []); }

  const counts = useMemo(() => ({
    found: PROSPECTS.length,
    waiting: PROSPECTS.filter((p) => !decisions[p.id]).length,
    approved: PROSPECTS.filter((p) => decisions[p.id] === 'approved').length,
    rejected: PROSPECTS.filter((p) => decisions[p.id] === 'rejected').length,
  }), [decisions]);
  const queue = PROSPECTS.filter((p) => decisions[p.id] === 'approved');
  const totalPain = PROSPECTS.reduce((sum, p) => sum + p.painMonthly, 0);

  return (
    <>
      <section className="finder-funnel" aria-label="Finder funnel">
        {[
          ['Found', counts.found], ['Waiting on owner', counts.waiting],
          ['In outreach queue', counts.approved], ['Rejected', counts.rejected],
        ].map(([label, value]) => (
          <div className="finder-stat card" key={label as string}>
            <span>{label}</span><strong>{value}</strong>
          </div>
        ))}
        <div className="finder-stat card">
          <span>Est. overdue pain / month</span>
          <strong>${totalPain.toLocaleString('en-CA')}</strong>
        </div>
      </section>

      <div className="finder-grid">
        <section className="card" aria-labelledby="finder-list-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="finder-list-title">Prospects with evidence</h2>
              <p className="card-sub">Fictional demo companies. Public signals only in the live version, owner approves every pitch.</p>
            </div>
            <button type="button" className="btn" onClick={reset}>Reset demo</button>
          </div>
          <div className="finder-list">
            {PROSPECTS.map((p) => {
              const decision = decisions[p.id];
              const open = openId === p.id;
              return (
                <article className="finder-row" key={p.id}>
                  <button type="button" className="finder-row-main" onClick={() => setOpenId(open ? null : p.id)} aria-expanded={open}>
                    <span className="finder-company">
                      <strong>{p.company}</strong>
                      <small>{p.city} · {p.trade} · {p.crew} crew · pain {p.overduePain.toLowerCase()}</small>
                    </span>
                    <span className="finder-score" aria-label={`Fit score ${p.fit} of 100`}>
                      <span className="finder-score-bar"><span style={{ width: `${p.fit}%` }} /></span>
                      <strong>{p.fit}</strong>
                    </span>
                  </button>
                  <div className="finder-chips">
                    {p.signals.map((s) => <span className="finder-chip" key={s.label}>{SIGNAL_LABEL[s.kind]}: {s.label}</span>)}
                    {decision && <span className={`finder-chip is-${decision}`}>{decision === 'approved' ? 'In outreach queue' : 'Rejected'}</span>}
                  </div>
                  {open && (
                    <div className="finder-detail">
                      <ul className="finder-evidence">
                        {p.signals.map((s) => <li key={s.evidence}>{s.evidence}</li>)}
                      </ul>
                      <p className="finder-pain">Estimated overdue pain: <strong>${p.painMonthly.toLocaleString('en-CA')} a month</strong> sitting unpaid longer than it should.</p>
                      <div className="finder-pitch">
                        <span>Pitch draft, owner approval required</span>
                        <p>{p.pitch}</p>
                      </div>
                      {!decision && (
                        <div className="finder-actions">
                          <button type="button" className="btn btn-approve" onClick={() => decide(p, 'approved')}>Approve outreach</button>
                          <button type="button" className="btn btn-quiet" onClick={() => decide(p, 'rejected')}>Reject</button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <div className="finder-side">
          <section className="card" aria-labelledby="finder-queue-title">
            <div className="card-head"><div>
              <h2 className="card-title" id="finder-queue-title">Outreach queue</h2>
              <p className="card-sub">Approved only. Nothing sends from this demo.</p>
            </div></div>
            {queue.length === 0
              ? <p className="finder-empty">Approve a prospect and it lands here, ready for a CASL compliant send.</p>
              : <ul className="finder-queue">{queue.map((p) => (
                  <li key={p.id}><strong>{p.company}</strong><span>Fit {p.fit} · {p.city}</span></li>
                ))}</ul>}
          </section>

          <section className="card" aria-labelledby="finder-audit-title">
            <div className="card-head"><div>
              <h2 className="card-title" id="finder-audit-title">Audit log</h2>
              <p className="card-sub">Every owner decision, recorded.</p>
            </div></div>
            {audit.length === 0
              ? <p className="finder-empty">No decisions yet.</p>
              : <ul className="finder-audit">{audit.map((row) => (
                  <li key={row.id}><span>{row.at}</span><p>{row.text}</p></li>
                ))}</ul>}
          </section>
        </div>
      </div>
    </>
  );
}
