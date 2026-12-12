import { daysBetween, formatDate } from '../date';
import { formatCad } from '../format';
import { LADDER } from './money';
import type {
  ChaseEvent,
  ChaseRung,
  ChaseStatus,
  Customer,
  Dataset,
  Invoice,
} from './types';

/** Human label for each ladder rung. */
export const RUNG_LABEL: Record<ChaseRung, string> = {
  1: 'Friendly reminder',
  2: 'Firm follow up',
  3: 'Escalation notice',
};

/** The outreach channel each rung uses. */
export type ChaseChannel = 'email' | 'text' | 'call';

export const RUNG_CHANNEL: Record<ChaseRung, ChaseChannel> = {
  1: 'email',
  2: 'text',
  3: 'call',
};

export const CHANNEL_LABEL: Record<ChaseChannel, string> = {
  email: 'Email',
  text: 'Text message',
  call: 'Phone call script',
};

/** The channel name inside a sentence. */
export const CHANNEL_WORD: Record<ChaseChannel, string> = {
  email: 'an email',
  text: 'a text message',
  call: 'a call script',
};

/** A short, plain sentence about how the channel works. */
export const CHANNEL_NOTE: Record<ChaseChannel, string> = {
  email: 'Sends to the customer mailbox.',
  text: 'Sends as one short text message.',
  call: 'The owner reads this script on the call. No call is placed by the app.',
};

export function channelFor(rung: ChaseRung): ChaseChannel {
  return RUNG_CHANNEL[rung];
}

/** The longest text message this console will draft. */
export const TEXT_LIMIT = 320;

/** Allowed state changes for a chase draft. Nothing else is legal. */
const ALLOWED: Record<ChaseStatus, ChaseStatus[]> = {
  drafted: ['approved', 'rejected'],
  approved: ['sent'],
  rejected: [],
  sent: [],
};

export function canTransition(from: ChaseStatus, to: ChaseStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function assertTransition(from: ChaseStatus, to: ChaseStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Blocked by the approval gate: ${from} cannot move to ${to}.`);
  }
}

/**
 * The next rung to draft: the highest rung that has come due, above anything
 * already handled for this invoice. A rung below the highest one is skipped,
 * because the agent never walks the ladder backwards.
 */
export function dueRung(daysOverdue: number, handledRungs: ChaseRung[]): ChaseRung | null {
  const floor = handledRungs.length > 0 ? Math.max(...handledRungs) : 0;
  let picked: ChaseRung | null = null;
  for (const step of LADDER) {
    if (daysOverdue >= step.triggerDay && step.rung > floor) {
      picked = step.rung;
    }
  }
  return picked;
}

export function rungSubject(rung: ChaseRung, invoice: Invoice): string {
  if (rung === 1) return `Invoice ${invoice.number} is past due`;
  if (rung === 2) return `Second notice: invoice ${invoice.number}`;
  return `Final notice before collections: invoice ${invoice.number}`;
}

/**
 * The draft body for a rung, written in the shape of its channel: an email,
 * a short text message, or a script the owner reads on the call.
 */
export function rungBody(rung: ChaseRung, invoice: Invoice, customer: Customer): string {
  const amount = formatCad(invoice.amount);
  const due = formatDate(invoice.dueDate);

  if (rung === 1) {
    return `Hi ${customer.contactName}, invoice ${invoice.number} for ${amount} was due on ${due}. Could you confirm when the payment is going out? If something is holding it up, a short reply is enough. Thanks, NorthPeak Heating and Air.`;
  }
  if (rung === 2) {
    return `Hi ${customer.contactName}, invoice ${invoice.number} for ${amount} was due ${due} and is still unpaid. Can you send payment this week, or reply with a date? NorthPeak Heating and Air. Reply STOP to opt out.`;
  }
  return `Hi ${customer.contactName}, this is Dan from NorthPeak Heating and Air. I am calling about invoice ${invoice.number} for ${amount}, due ${due}. It is now more than 45 days past due. I wanted to check if the payment is scheduled, and whether anything on your side needs sorting out first. If it helps, I can send the invoice again while we are on the call. Thank you.`;
}

/** Build the drafts a nightly run would create for the current ladder state. */
export function buildDrafts(input: {
  asOf: string;
  invoices: Invoice[];
  customers: Customer[];
  chaseEvents: ChaseEvent[];
  createdAt: string;
}): ChaseEvent[] {
  const { asOf, invoices, customers, chaseEvents, createdAt } = input;
  const customerById = new Map(customers.map((customer) => [customer.id, customer]));

  return invoices
    .filter((invoice) => invoice.status === 'overdue')
    .map((invoice) => ({ invoice, daysOverdue: daysBetween(asOf, invoice.dueDate) }))
    .filter((entry) => entry.daysOverdue > 0)
    .sort((a, b) => b.daysOverdue - a.daysOverdue)
    .flatMap(({ invoice, daysOverdue }) => {
      // A rung that already exists in any state is never drafted twice.
      const existingRungs = chaseEvents
        .filter((event) => event.invoiceId === invoice.id)
        .map((event) => event.rung);
      const rung = dueRung(daysOverdue, existingRungs);
      if (!rung) return [];

      const customer = customerById.get(invoice.customerId);
      if (!customer) return [];

      return [
        {
          id: `draft_${invoice.id}_${rung}`,
          invoiceId: invoice.id,
          rung,
          subject: rungSubject(rung, invoice),
          body: rungBody(rung, invoice, customer),
          status: 'drafted' as ChaseStatus,
          createdBy: 'Chase agent',
          createdAt,
          approvedAt: null,
          approvedBy: null,
        },
      ];
    });
}

export function draftsFromDataset(dataset: Dataset, asOf: string, createdAt: string): ChaseEvent[] {
  return buildDrafts({
    asOf,
    invoices: dataset.invoices,
    customers: dataset.customers,
    chaseEvents: dataset.chaseEvents,
    createdAt,
  });
}
