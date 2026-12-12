import type { PipelineBoard as Board, PipelineJob } from '@/lib/domain/pipeline';
import { formatDate } from '@/lib/date';
import { formatCad, plural } from '@/lib/format';

function JobCard({ job }: { job: PipelineJob }) {
  return (
    <li className="stage-job">
      <div className="stage-job-head">
        <span className="customer-name">{job.customerName}</span>
        <span className="amount num">{formatCad(job.value)}</span>
      </div>
      <p className="stage-job-title">{job.title}</p>
      <p className="stage-job-meta">
        <span>
          {job.ageDays} {plural(job.ageDays, 'day')} in stage
        </span>
        {job.scheduledDate ? (
          <>
            <span className="draft-dot">·</span>
            <span>On site {formatDate(job.scheduledDate)}</span>
          </>
        ) : null}
      </p>
    </li>
  );
}

export function PipelineBoard({ board }: { board: Board }) {
  return (
    <>
      <div className="pipeline-grid">
        {board.stages.map((stage) => (
          <section className="card stage" key={stage.key} aria-labelledby={`stage-${stage.key}`}>
            <div className="stage-head">
              <div>
                <h2 className="stage-title" id={`stage-${stage.key}`}>
                  {stage.label}
                </h2>
                <p className="stage-blurb">{stage.blurb}</p>
              </div>
              <div className="stage-total">
                <strong className="num">{formatCad(stage.total)}</strong>
                <span>
                  {stage.jobs.length} {plural(stage.jobs.length, 'job')}
                </span>
              </div>
            </div>

            {stage.jobs.length === 0 ? (
              <p className="stage-empty">Nothing in this stage right now.</p>
            ) : (
              <ul className="stage-list">
                {stage.jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <section className="card uninvoiced" aria-labelledby="uninvoiced-title">
        <div className="uninvoiced-head">
          <div>
            <p className="eyebrow">Completed, not invoiced</p>
            <h2 className="card-title" id="uninvoiced-title">
              Finished work that has no invoice yet
            </h2>
            <p className="card-sub">
              This is money you have earned but not asked for. Invoice it before the customer forgets.
            </p>
          </div>
          <p className="uninvoiced-total">
            <span className="kpi-label">Waiting to invoice</span>
            <strong className="num">{formatCad(board.completedTotal)}</strong>
            <span className="uninvoiced-count">
              {board.completed.length} {plural(board.completed.length, 'job')}
            </span>
          </p>
        </div>

        {board.completed.length === 0 ? (
          <p className="stage-empty">Nothing waiting to invoice. Every finished job has a bill.</p>
        ) : (
          <ul className="uninvoiced-list">
            {board.completed.map((job) => (
              <li className="uninvoiced-job" key={job.id}>
                <div>
                  <div className="customer-name">{job.customerName}</div>
                  <div className="customer-area">
                    {job.customerArea} · {job.title}
                  </div>
                </div>
                <div className="uninvoiced-meta">
                  <span className="amount num">{formatCad(job.value)}</span>
                  <span className="stage-job-meta">
                    Finished {job.ageDays} {plural(job.ageDays, 'day')} ago
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
