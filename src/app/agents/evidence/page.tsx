import type { Metadata } from 'next';
import Link from 'next/link';
import runRecord from '../../../../agents/sandcovery-live-evidence.json';
import firstAttempt from '../../../../agents/sandcovery-live-attempt1-node-missing.json';
import { PageHeader } from '@/components/PageHeader';
import {
  AGENTS,
  AGENT_ORDER,
  agentCardPath,
  agentStatusPath,
  DOCS_URL,
  type AgentSlug,
} from '@/lib/agents/registry';
import { getQueueView } from '@/lib/data/queue-store';
import { formatTimestamp } from '@/lib/date';
import { RUNG_LABEL } from '@/lib/domain/queue';
import { formatCad, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Run evidence · BackOffice GTA' };
export const dynamic = 'force-dynamic';

function RunFact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{children}</td>
    </tr>
  );
}

export default async function AgentEvidencePage() {
  const { asOf, drafts, audit, lastRun } = await getQueueView();

  const waiting = drafts.filter((draft) => draft.status === 'drafted').length;
  const approved = drafts.filter((draft) => draft.status === 'approved').length;
  const rejected = drafts.filter((draft) => draft.status === 'rejected').length;
  const sent = drafts.filter((draft) => draft.status === 'sent').length;
  const draftTotal = runRecord.drafts.reduce((sum, draft) => sum + draft.amount, 0);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Agents"
        title="Run evidence"
        lede="What the three agents claim, and the record behind it. One live Chaser run is on file. The Bookkeeper and the Supervisor run on request and keep no schedule."
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatTimestamp(asOf)}</span>
          </>
        }
      />

      <section className="card" aria-labelledby="agents-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="agents-title">
              Public agent cards
            </h2>
            <p className="card-sub">
              Each card is served as JSON. Each status link returns the same small answer an agent
              caller would read.
            </p>
          </div>
          <p className="card-aside">
            <strong>{AGENT_ORDER.length}</strong> agents
          </p>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Agent</th>
                <th scope="col">Role</th>
                <th scope="col">Card</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {AGENT_ORDER.map((slug: AgentSlug) => (
                <tr key={slug}>
                  <td className="customer-name">{AGENTS[slug].name}</td>
                  <td className="agent-role">{AGENTS[slug].role}</td>
                  <td>
                    <a className="evidence-link" href={agentCardPath(slug)}>
                      agent-card.json
                    </a>
                  </td>
                  <td>
                    <a className="evidence-link" href={agentStatusPath(slug)}>
                      /agents/{slug}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-note">
          Cards name the site origin and point their documentation and provider links at the
          repository on GitHub.
        </p>
      </section>

      <h2 className="section-title evidence-heading">Chaser run, Dec 11, 2026</h2>

      <section className="kpis" aria-label="Chaser run totals">
        <article className="kpi">
          <p className="kpi-label">Overdue invoices checked</p>
          <p className="kpi-value num">{runRecord.invoicesChecked}</p>
          <p className="kpi-sub">Inside one Sandcovery sandbox</p>
        </article>

        <article className="kpi is-danger">
          <p className="kpi-label">Overdue total</p>
          <p className="kpi-value num">{formatCad(runRecord.overdueTotal)}</p>
          <p className="kpi-sub">
            <strong>{formatCad(draftTotal)}</strong> across the drafts written
          </p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Drafts created</p>
          <p className="kpi-value num">{runRecord.drafts.length}</p>
          <p className="kpi-sub">No email sent. Every draft waited for a human yes.</p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Sandbox after the run</p>
          <p className="kpi-value">Destroyed</p>
          <p className="kpi-sub">The run record kept the evidence</p>
        </article>
      </section>

      <section className="card" aria-labelledby="run-record-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="run-record-title">
              Run record
            </h2>
            <p className="card-sub">
              Taken from the committed live record, not rewritten for this page.
            </p>
          </div>
          <p className="card-aside">
            <a className="evidence-link" href={`${DOCS_URL}/blob/main/agents/sandcovery-live-evidence.json`}>
              sandcovery-live-evidence.json
            </a>
          </p>
        </div>

        <div className="table-wrap">
          <table className="run-facts">
            <tbody>
              <RunFact label="Agent">Chaser</RunFact>
              <RunFact label="Started">
                {formatTimestamp(runRecord.runStartedAt.slice(0, 16))} UTC
              </RunFact>
              <RunFact label="Provider">Sandcovery</RunFact>
              <RunFact label="Machine landed">
                {runRecord.landedSlug} ({runRecord.attempts[0].provider})
              </RunFact>
              <RunFact label="Sandbox">
                <span className="invoice-number">{runRecord.sandboxId}</span>
              </RunFact>
              <RunFact label="Sandbox life">
                Started for the run, then destroyed. No sandbox is still running for this record.
              </RunFact>
              <RunFact label="Invoices checked">{runRecord.invoicesChecked} overdue invoices</RunFact>
              <RunFact label="Overdue total">{formatCad(runRecord.overdueTotal)}</RunFact>
              <RunFact label="Drafts created">{runRecord.drafts.length} chase drafts, none sent</RunFact>
              <RunFact label="Host">{runRecord.host}</RunFact>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="drafts-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="drafts-title">
              What the run drafted
            </h2>
            <p className="card-sub">
              Each row is one draft from the live run. The rung follows the ladder from the days
              overdue.
            </p>
          </div>
          <p className="card-aside">
            <strong className="num">{formatCad(draftTotal)}</strong> in total
          </p>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Invoice</th>
                <th scope="col" className="right">
                  Amount
                </th>
                <th scope="col" className="right">
                  Days overdue
                </th>
                <th scope="col">Rung drafted</th>
              </tr>
            </thead>
            <tbody>
              {runRecord.drafts.map((draft) => (
                <tr key={draft.invoice}>
                  <td>
                    <span className="invoice-number">{draft.invoice}</span>
                  </td>
                  <td className="right">
                    <span className="amount">{formatCad(draft.amount)}</span>
                  </td>
                  <td className="right">
                    <span className="days">
                      {draft.daysOverdue} <small>days</small>
                    </span>
                  </td>
                  <td>
                    <span className="rung-name">
                      Rung {draft.rung}, <b>{RUNG_LABEL[draft.rung as 1 | 2 | 3].toLowerCase()}</b>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-note">
          The run drafted rungs 1, 2 and 3. No email was sent, so no send record exists. The first
          attempt at 18:08 UTC stopped with exit code {firstAttempt.exit_code} because node was not
          installed in that sandbox. The retry ran the payload and wrote this record.
        </p>
      </section>

      <h2 className="section-title evidence-heading">Current queue state</h2>

      <section className="kpis" aria-label="Current queue state">
        <article className="kpi">
          <p className="kpi-label">Waiting for approval</p>
          <p className="kpi-value num">{waiting}</p>
          <p className="kpi-sub">Drafts with no decision yet</p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Approved</p>
          <p className="kpi-value num">{approved}</p>
          <p className="kpi-sub">Waiting for the email worker</p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Rejected</p>
          <p className="kpi-value num">{rejected}</p>
          <p className="kpi-sub">Will not send</p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Audit entries</p>
          <p className="kpi-value num">{audit.length}</p>
          <p className="kpi-sub">
            <strong>{sent}</strong> sent chases on file
          </p>
        </article>
      </section>

      <section className="card" aria-labelledby="queue-state-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="queue-state-title">
              Where the queue stands now
            </h2>
            <p className="card-sub">
              This is the queue in this browser. Approve or reject a draft and the counts move with
              you. A fresh visitor starts with 12 waiting drafts.
            </p>
          </div>
          <p className="card-aside">
            <Link className="evidence-link" href="/queue">
              Open the queue
            </Link>
          </p>
        </div>

        <div className="table-wrap">
          <table className="run-facts">
            <tbody>
              <RunFact label="As of">{formatTimestamp(asOf)}</RunFact>
              <RunFact label="Last agent run">
                {lastRun
                  ? `${formatTimestamp(lastRun.at)}, ${lastRun.created} ${plural(lastRun.created, 'draft')} created`
                  : 'Not run yet in this browser'}
              </RunFact>
              <RunFact label="Overdue checked">
                {lastRun ? `${lastRun.checked} invoices` : 'No run on file'}
              </RunFact>
              <RunFact label="Seed">
                The app seeds 12 drafts from 14 overdue invoices at $38,450 on the first visit.
              </RunFact>
            </tbody>
          </table>
        </div>
        <p className="table-note">
          The nightly run in this demo build is simulated on the app server. The Dec 11 sandbox run
          above is the live record.
        </p>
      </section>
    </div>
  );
}
