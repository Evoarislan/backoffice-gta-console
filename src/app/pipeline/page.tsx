import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { PipelineBoard } from '@/components/pipeline/PipelineBoard';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getDataset } from '@/lib/data/repo';
import { formatDate, torontoToday } from '@/lib/date';
import { buildPipeline } from '@/lib/domain/pipeline';
import { formatCad, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Pipeline · BackOffice GTA' };
export const dynamic = 'force-dynamic';

export default async function PipelinePage() {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const board = buildPipeline(dataset, asOf);

  const openJobs = board.stages.flatMap((stage) => stage.jobs);
  const openTotal = board.stages.reduce((sum, stage) => sum + stage.total, 0);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Clients · Pipeline"
        title="Job pipeline"
        lede={`Leads, quotes and booked work at ${DEMO_COMPANY.name}, with money that is done but not yet invoiced.`}
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatDate(asOf)}</span>
          </>
        }
      />

      <section className="kpis pipeline-kpis" aria-label="Pipeline totals">
        <article className="kpi">
          <p className="kpi-label">Open work</p>
          <p className="kpi-value num">{formatCad(openTotal)}</p>
          <p className="kpi-sub">
            {openJobs.length} {plural(openJobs.length, 'job')} in leads, quotes and scheduled
          </p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Completed, not invoiced</p>
          <p className="kpi-value num">{formatCad(board.completedTotal)}</p>
          <p className="kpi-sub">
            {board.completed.length} {plural(board.completed.length, 'job')} waiting to be billed
          </p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Leads and quotes</p>
          <p className="kpi-value num">
            {board.stages[0]?.jobs.length ?? 0} + {board.stages[1]?.jobs.length ?? 0}
          </p>
          <p className="kpi-sub">not sold yet</p>
        </article>

        <article className="kpi">
          <p className="kpi-label">Scheduled</p>
          <p className="kpi-value num">{board.stages[2]?.jobs.length ?? 0}</p>
          <p className="kpi-sub">sold work with a date</p>
        </article>
      </section>

      <PipelineBoard board={board} />
    </div>
  );
}
