import { cookies } from 'next/headers';
import { torontoTimestamp, torontoToday } from '../date';
import { assertTransition, buildDrafts, draftsFromDataset, CHANNEL_LABEL, channelFor } from '../domain/queue';
import type { AuditEntry, ChaseEvent, ChaseStatus, Dataset } from '../domain/types';
import { getDataset } from './repo';

export interface RunRecord {
  at: string;
  created: number;
  checked: number;
}

export interface QueueView {
  asOf: string;
  dataset: Dataset;
  drafts: ChaseEvent[];
  audit: AuditEntry[];
  lastRun: RunRecord | null;
}

/** A decision the visitor made on one draft. `a` approved, `r` rejected, `s` sent. */
interface Decision {
  s: 'a' | 'r' | 's';
  at: string;
}

/**
 * The whole visitor state, stored in one cookie. Nothing lives in module memory,
 * so every serverless request rebuilds the queue from the seed plus this cookie.
 */
interface PersistedState {
  v: 1;
  asOf: string;
  decisions: Record<string, Decision>;
  runs: RunRecord[];
}

export interface QueueMutation {
  state: PersistedState;
  changed: boolean;
}

/** The demo owner is the only human actor in this build. */
const OPERATOR = 'Dan Whitfield';

export const QUEUE_COOKIE = 'backoffice_queue';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function emptyState(asOf: string): PersistedState {
  return { v: 1, asOf, decisions: {}, runs: [] };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function encodeQueueState(state: PersistedState): string {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(state)));
}

/** The Set-Cookie value for a state. Plain and readable by this app only. */
export function queueCookieHeader(state: PersistedState): string {
  return `${QUEUE_COOKIE}=${encodeQueueState(state)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}`;
}

function isDecision(value: unknown): value is Decision {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (entry.s === 'a' || entry.s === 'r' || entry.s === 's') && typeof entry.at === 'string';
}

/** Decode a cookie value. Anything that does not match the shape is ignored. */
function decodeQueueState(value: string | undefined | null): PersistedState | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(base64UrlToBytes(value)));
    if (typeof parsed !== 'object' || parsed === null) return null;
    const state = parsed as Record<string, unknown>;
    if (state.v !== 1 || typeof state.asOf !== 'string') return null;
    if (typeof state.decisions !== 'object' || state.decisions === null) return null;

    const decisions: Record<string, Decision> = {};
    for (const [key, entry] of Object.entries(state.decisions as Record<string, unknown>)) {
      if (isDecision(entry)) decisions[key] = entry;
    }

    const runs: RunRecord[] = Array.isArray(state.runs)
      ? state.runs.filter(
          (run): run is RunRecord =>
            typeof run === 'object' &&
            run !== null &&
            typeof (run as RunRecord).at === 'string' &&
            typeof (run as RunRecord).created === 'number' &&
            typeof (run as RunRecord).checked === 'number',
        )
      : [];

    return { v: 1, asOf: state.asOf, decisions, runs };
  } catch {
    return null;
  }
}

/** Read the queue cookie from a request, for route handlers. */
export function queueCookieFrom(request: Request): string | undefined {
  const header = request.headers.get('cookie');
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === QUEUE_COOKIE) return rest.join('=');
  }
  return undefined;
}

/** Read the queue cookie in a server component. */
async function queueCookieFromStore(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(QUEUE_COOKIE)?.value;
}

/**
 * The state for this request: the cookie when it is valid. Decisions carry over
 * to a new day, but runs are per day, so yesterday's runs are dropped.
 */
function stateFor(cookieValue: string | undefined, asOf: string): PersistedState {
  const decoded = decodeQueueState(cookieValue);
  if (!decoded) return emptyState(asOf);
  if (decoded.asOf === asOf) return decoded;
  return {
    v: 1,
    asOf,
    decisions: decoded.decisions,
    runs: decoded.runs.filter((run) => run.at.startsWith(asOf)),
  };
}

function seedDrafts(dataset: Dataset, asOf: string): ChaseEvent[] {
  return draftsFromDataset(dataset, asOf, `${asOf}T06:00`);
}

function seedAudit(dataset: Dataset, drafts: ChaseEvent[], asOf: string): AuditEntry[] {
  const invoiceNumber = new Map(dataset.invoices.map((invoice) => [invoice.id, invoice.number]));

  const sentEntries: AuditEntry[] = dataset.chaseEvents
    .filter((event) => event.status === 'sent')
    .map((event, index) => ({
      id: `seed_sent_${index + 1}`,
      actor: event.approvedBy ?? OPERATOR,
      action: 'chase.sent',
      targetType: 'invoice',
      targetId: invoiceNumber.get(event.invoiceId) ?? event.invoiceId,
      detail: `Rung ${event.rung} ${CHANNEL_LABEL[channelFor(event.rung)].toLowerCase()} sent after approval.`,
      at: `${event.approvedAt ?? event.createdAt}T09:00`,
    }));

  // The agent run that created the drafts now waiting in the queue.
  const runEntry: AuditEntry = {
    id: 'seed_run_1',
    actor: 'Chase agent',
    action: 'agent.run',
    targetType: 'queue',
    targetId: 'nightly',
    detail: `Simulated local run checked the ladder and created ${drafts.length} chase drafts for review.`,
    at: `${asOf}T06:00`,
  };

  return [...sentEntries, runEntry];
}

/** Drafts for this request: the seeded drafts, the visitor's decisions, then any run drafts. */
function viewDrafts(dataset: Dataset, asOf: string, state: PersistedState): ChaseEvent[] {
  const decided = seedDrafts(dataset, asOf).map((draft) => {
    const decision = state.decisions[draft.id];
    if (!decision) return draft;
    const status: ChaseStatus = decision.s === 'a' ? 'approved' : decision.s === 'r' ? 'rejected' : 'sent';
    return {
      ...draft,
      status,
      approvedAt: status === 'rejected' ? null : decision.at,
      approvedBy: status === 'rejected' ? null : OPERATOR,
    };
  });

  // A run never drafts a rung that already exists in any state, so a repeat run
  // adds nothing. Rebuilding it here keeps the result the same on every request.
  const extra = buildDrafts({
    asOf,
    invoices: dataset.invoices,
    customers: dataset.customers,
    chaseEvents: [...dataset.chaseEvents, ...decided],
    createdAt: state.runs.at(-1)?.at ?? `${asOf}T06:00`,
  });

  return [...decided, ...extra];
}

function decisionAudit(dataset: Dataset, drafts: ChaseEvent[], state: PersistedState): AuditEntry[] {
  const invoiceNumber = new Map(dataset.invoices.map((invoice) => [invoice.id, invoice.number]));

  return drafts.flatMap((draft) => {
    const decision = state.decisions[draft.id];
    if (!decision) return [];

    const targetId = invoiceNumber.get(draft.invoiceId) ?? draft.invoiceId;
    const channel = CHANNEL_LABEL[channelFor(draft.rung)].toLowerCase();
    if (decision.s === 'a') {
      return [
        {
          id: `audit_approved_${draft.id}`,
          actor: OPERATOR,
          action: 'chase.approved',
          targetType: 'invoice',
          targetId,
          detail: `Rung ${draft.rung} ${channel} draft approved. Nothing has been sent or called yet.`,
          at: decision.at,
        },
      ];
    }
    if (decision.s === 'r') {
      return [
        {
          id: `audit_rejected_${draft.id}`,
          actor: OPERATOR,
          action: 'chase.rejected',
          targetType: 'invoice',
          targetId,
          detail: `Rung ${draft.rung} ${channel} draft rejected. It will not send.`,
          at: decision.at,
        },
      ];
    }
    return [
      {
        id: `audit_sent_${draft.id}`,
        actor: 'Email worker',
        action: 'chase.sent',
        targetType: 'invoice',
        targetId,
        detail: `Rung ${draft.rung} ${channel} sent after approval by ${draft.approvedBy ?? OPERATOR}.`,
        at: decision.at,
      },
    ];
  });
}

function runAudit(runs: RunRecord[]): AuditEntry[] {
  return runs.map((run) => ({
    id: `audit_run_${run.at}`,
    actor: 'Chase agent',
    action: 'agent.run',
    targetType: 'queue',
    targetId: 'nightly',
    detail: `Simulated local run checked the ladder and created ${run.created} new ${
      run.created === 1 ? 'draft' : 'drafts'
    }.`,
    at: run.at,
  }));
}

function viewFor(dataset: Dataset, state: PersistedState): QueueView {
  const asOf = state.asOf;
  const drafts = viewDrafts(dataset, asOf, state);
  const seedRun: RunRecord = {
    at: `${asOf}T06:00`,
    created: drafts.length,
    checked: dataset.invoices.filter((invoice) => invoice.status === 'overdue').length,
  };
  const runs = [...state.runs, seedRun].sort((a, b) => (a.at < b.at ? 1 : -1));

  const audit = [
    ...seedAudit(dataset, drafts, asOf),
    ...decisionAudit(dataset, drafts, state),
    ...runAudit(state.runs),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));

  return { asOf, dataset, drafts, audit, lastRun: runs[0] ?? null };
}

export async function getQueueView(): Promise<QueueView> {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const state = stateFor(await queueCookieFromStore(), asOf);
  return viewFor(dataset, state);
}

/** Approve a drafted entry. The gate still blocks every other status. */
export async function approveDraft(
  id: string,
  cookieValue: string | undefined,
): Promise<QueueMutation> {
  return decide(id, cookieValue, 'a');
}

/** Reject a drafted entry. */
export async function rejectDraft(
  id: string,
  cookieValue: string | undefined,
): Promise<QueueMutation> {
  return decide(id, cookieValue, 'r');
}

/** The only path to a sent chase email. The gate rejects every status except approved. */
export async function sendDraft(
  id: string,
  cookieValue: string | undefined,
): Promise<QueueMutation> {
  return decide(id, cookieValue, 's');
}

async function decide(
  id: string,
  cookieValue: string | undefined,
  next: Decision['s'],
): Promise<QueueMutation> {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const state = stateFor(cookieValue, asOf);
  const draft = viewDrafts(dataset, asOf, state).find((entry) => entry.id === id);
  if (!draft) return { state, changed: false };

  const target: ChaseStatus = next === 'a' ? 'approved' : next === 'r' ? 'rejected' : 'sent';
  try {
    assertTransition(draft.status, target);
  } catch {
    return { state, changed: false };
  }

  return {
    state: {
      ...state,
      asOf,
      decisions: { ...state.decisions, [id]: { s: next, at: torontoTimestamp() } },
    },
    changed: true,
  };
}

/** Simulates the nightly Chaser run. Production runs this in a Sandcovery sandbox. */
export async function runNightlyAgents(cookieValue: string | undefined): Promise<QueueMutation> {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);
  const state = stateFor(cookieValue, asOf);
  const drafts = viewDrafts(dataset, asOf, state);

  const created = buildDrafts({
    asOf,
    invoices: dataset.invoices,
    customers: dataset.customers,
    chaseEvents: [...dataset.chaseEvents, ...drafts],
    createdAt: torontoTimestamp(),
  });

  const run: RunRecord = {
    at: torontoTimestamp(),
    created: created.length,
    checked: dataset.invoices.filter((invoice) => invoice.status === 'overdue').length,
  };

  return {
    state: { ...state, asOf, runs: [...state.runs, run] },
    changed: true,
  };
}
