import { torontoTimestamp, torontoToday } from '../date';
import { assertTransition, buildDrafts, draftsFromDataset } from '../domain/queue';
import type { AuditEntry, ChaseEvent, Dataset } from '../domain/types';
import { getDataset } from './repo';

export interface RunRecord {
  at: string;
  created: number;
  checked: number;
}

interface QueueState {
  asOf: string;
  drafts: ChaseEvent[];
  audit: AuditEntry[];
  lastRun: RunRecord | null;
  seq: number;
}

export interface QueueView {
  asOf: string;
  dataset: Dataset;
  drafts: ChaseEvent[];
  audit: AuditEntry[];
  lastRun: RunRecord | null;
}

/** The demo owner is the only human actor in this build. */
const OPERATOR = 'Dan Whitfield';

const globalForQueue = globalThis as unknown as { __backofficeQueue?: QueueState };

function seedState(dataset: Dataset, asOf: string): QueueState {
  const runAt = `${asOf}T06:00`;
  const drafts = draftsFromDataset(dataset, asOf, runAt);

  const invoiceNumber = new Map(dataset.invoices.map((invoice) => [invoice.id, invoice.number]));

  // The rung 1 and rung 2 emails already in chase history.
  const sentEntries: AuditEntry[] = dataset.chaseEvents
    .filter((event) => event.status === 'sent')
    .map((event, index) => ({
      id: `seed_sent_${index + 1}`,
      actor: event.approvedBy ?? OPERATOR,
      action: 'chase.sent',
      targetType: 'invoice',
      targetId: invoiceNumber.get(event.invoiceId) ?? event.invoiceId,
      detail: `Rung ${event.rung} sent after approval.`,
      at: `${event.approvedAt ?? event.createdAt}T09:00`,
    }));

  // The agent run that created the 12 drafts now waiting in the queue.
  const runEntry: AuditEntry = {
    id: 'seed_run_1',
    actor: 'Chase agent',
    action: 'agent.run',
    targetType: 'queue',
    targetId: 'nightly',
    detail: `Simulated local run checked the ladder and created ${drafts.length} chase drafts for review.`,
    at: runAt,
  };

  const audit = [...sentEntries, runEntry].sort((a, b) => (a.at < b.at ? 1 : -1));

  return {
    asOf,
    drafts,
    audit,
    lastRun: { at: runAt, created: drafts.length, checked: drafts.length },
    seq: 1,
  };
}

function state(dataset: Dataset, asOf: string): QueueState {
  const existing = globalForQueue.__backofficeQueue;
  if (existing && existing.asOf === asOf) return existing;
  const fresh = seedState(dataset, asOf);
  globalForQueue.__backofficeQueue = fresh;
  return fresh;
}

export async function getQueueView(): Promise<QueueView> {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const queue = state(dataset, asOf);
  const { asOf: _stateAsOf, ...rest } = queue;
  return { asOf, dataset, ...rest };
}

export async function approveDraft(id: string): Promise<void> {
  const view = await getQueueView();
  const queue = globalForQueue.__backofficeQueue;
  if (!queue) return;
  const draft = queue.drafts.find((entry) => entry.id === id);
  if (!draft) return;

  assertTransition(draft.status, 'approved');

  draft.status = 'approved';
  draft.approvedAt = torontoTimestamp();
  draft.approvedBy = OPERATOR;
  queue.seq += 1;
  queue.audit.unshift({
    id: `audit_${queue.seq}`,
    actor: OPERATOR,
    action: 'chase.approved',
    targetType: 'invoice',
    targetId: invoiceNumberFor(view.dataset, draft.invoiceId),
    detail: `Rung ${draft.rung} draft approved. No email has been sent yet.`,
    at: torontoTimestamp(),
  });
}

export async function rejectDraft(id: string): Promise<void> {
  const view = await getQueueView();
  const queue = globalForQueue.__backofficeQueue;
  if (!queue) return;
  const draft = queue.drafts.find((entry) => entry.id === id);
  if (!draft) return;

  assertTransition(draft.status, 'rejected');

  draft.status = 'rejected';
  queue.seq += 1;
  queue.audit.unshift({
    id: `audit_${queue.seq}`,
    actor: OPERATOR,
    action: 'chase.rejected',
    targetType: 'invoice',
    targetId: invoiceNumberFor(view.dataset, draft.invoiceId),
    detail: `Rung ${draft.rung} draft rejected. It will not send.`,
    at: torontoTimestamp(),
  });
}

/**
 * The only path to a sent chase email.
 * The gate rejects every status except approved.
 */
export async function sendDraft(id: string): Promise<void> {
  const view = await getQueueView();
  const queue = globalForQueue.__backofficeQueue;
  if (!queue) return;
  const draft = queue.drafts.find((entry) => entry.id === id);
  if (!draft) return;

  assertTransition(draft.status, 'sent');

  draft.status = 'sent';
  queue.seq += 1;
  queue.audit.unshift({
    id: `audit_${queue.seq}`,
    actor: 'Email worker',
    action: 'chase.sent',
    targetType: 'invoice',
    targetId: invoiceNumberFor(view.dataset, draft.invoiceId),
    detail: `Rung ${draft.rung} sent after approval by ${draft.approvedBy ?? OPERATOR}.`,
    at: torontoTimestamp(),
  });
}

/** Simulates the nightly Chaser run. Production runs this in a Sandcovery sandbox. */
export async function runNightlyAgents(): Promise<RunRecord> {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const queue = state(dataset, asOf);

  const history = [...dataset.chaseEvents, ...queue.drafts];
  const created = buildDrafts({
    asOf,
    invoices: dataset.invoices,
    customers: dataset.customers,
    chaseEvents: history,
    createdAt: torontoTimestamp(),
  });

  queue.drafts.push(...created);
  queue.seq += 1;
  queue.audit.unshift({
    id: `audit_${queue.seq}`,
    actor: 'Chase agent',
    action: 'agent.run',
    targetType: 'queue',
    targetId: 'nightly',
    detail: `Simulated local run checked the ladder and created ${created.length} new ${created.length === 1 ? 'draft' : 'drafts'}.`,
    at: torontoTimestamp(),
  });

  const run: RunRecord = {
    at: torontoTimestamp(),
    created: created.length,
    checked: dataset.invoices.filter((invoice) => invoice.status === 'overdue').length,
  };
  queue.lastRun = run;
  return run;
}

function invoiceNumberFor(dataset: Dataset, invoiceId: string): string {
  return dataset.invoices.find((invoice) => invoice.id === invoiceId)?.number ?? invoiceId;
}
