import { daysBetween } from '../date';
import type { Dataset, JobStage } from './types';

export type OpenStage = Extract<JobStage, 'lead' | 'quoted' | 'scheduled'>;

export interface PipelineJob {
  id: string;
  customerName: string;
  customerArea: string;
  title: string;
  value: number;
  ageDays: number;
  scheduledDate: string | null;
}

export interface PipelineStage {
  key: OpenStage;
  label: string;
  blurb: string;
  jobs: PipelineJob[];
  total: number;
}

export interface PipelineBoard {
  stages: PipelineStage[];
  completed: PipelineJob[];
  completedTotal: number;
}

const STAGE_COPY: Record<OpenStage, { label: string; blurb: string }> = {
  lead: { label: 'Leads', blurb: 'New enquiries that need a site visit or a price.' },
  quoted: { label: 'Quoted', blurb: 'Prices out with the customer. Waiting on a yes.' },
  scheduled: { label: 'Scheduled', blurb: 'Sold work with a date on the calendar.' },
};

function toJob(dataset: Dataset, jobId: string, asOf: string): PipelineJob | null {
  const job = dataset.jobs.find((entry) => entry.id === jobId);
  if (!job) return null;
  const customer = dataset.customers.find((entry) => entry.id === job.customerId);

  return {
    id: job.id,
    customerName: customer?.name ?? 'Unknown customer',
    customerArea: customer?.area ?? '',
    title: job.title,
    value: job.value,
    ageDays: daysBetween(asOf, job.stageEnteredDate),
    scheduledDate: job.scheduledDate,
  };
}

/** The job pipeline, grouped by stage. Finished work that has no invoice is called out. */
export function buildPipeline(dataset: Dataset, asOf: string): PipelineBoard {
  const stages = (Object.keys(STAGE_COPY) as OpenStage[]).map((key) => {
    const jobs = dataset.jobs
      .filter((job) => job.stage === key)
      .map((job) => toJob(dataset, job.id, asOf))
      .filter((job): job is PipelineJob => job !== null)
      .sort((a, b) => b.ageDays - a.ageDays);

    return {
      key,
      label: STAGE_COPY[key].label,
      blurb: STAGE_COPY[key].blurb,
      jobs,
      total: jobs.reduce((sum, job) => sum + job.value, 0),
    };
  });

  const completed = dataset.jobs
    .filter((job) => job.stage === 'completed')
    .map((job) => toJob(dataset, job.id, asOf))
    .filter((job): job is PipelineJob => job !== null)
    .sort((a, b) => b.ageDays - a.ageDays);

  return {
    stages,
    completed,
    completedTotal: completed.reduce((sum, job) => sum + job.value, 0),
  };
}
