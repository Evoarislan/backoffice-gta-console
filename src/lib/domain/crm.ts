import { addDays, daysBetween } from '../date';
import { LADDER } from './money';
import { CHANNEL_LABEL, channelFor, type ChaseChannel } from './queue';
import { HEALTH_LABEL, healthFor, type ClientHealth } from './clients';
import type { AuditEntry, ChaseRung, Customer, Dataset, InvoiceStatus } from './types';

const OPEN_STATUSES: InvoiceStatus[] = ['sent', 'current', 'overdue', 'escalated'];

/** One invoice as the CRM detail panel shows it. */
export interface CrmInvoice {
  id: string;
  number: string;
  amount: number;
  issuedDate: string;
  dueDate: string;
  status: InvoiceStatus;
  daysOverdue: number | null;
}

/** One line from the audit log about this customer. */
export interface CrmChase {
  id: string;
  label: string;
  detail: string;
  at: string;
}

export interface CrmTouch {
  label: string;
  date: string;
}

export interface CrmFollowUp {
  label: string;
  date: string;
  late: boolean;
}

export interface CrmContact {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  area: string;
  openBalance: number;
  overdueAmount: number;
  health: ClientHealth;
  lastTouch: CrmTouch | null;
  nextFollowUp: CrmFollowUp | null;
  invoices: CrmInvoice[];
  chases: CrmChase[];
}

const AUDIT_LABEL: Record<string, string> = {
  'chase.sent': 'Chase sent',
  'chase.approved': 'Draft approved',
  'chase.rejected': 'Draft rejected',
};

const HELPER = 'NorthPeak Heating and Air';

function chaseLabel(rung: ChaseRung): string {
  const channel: ChaseChannel = channelFor(rung);
  return `Rung ${rung} ${CHANNEL_LABEL[channel].toLowerCase()}`;
}

/** Every customer with the figures the CRM view needs. Worst health first. */
export function buildCrmContacts(input: {
  dataset: Dataset;
  asOf: string;
  audit: AuditEntry[];
}): CrmContact[] {
  const { dataset, asOf, audit } = input;

  const rows = dataset.customers.map((customer: Customer) => {
    const invoices = dataset.invoices.filter((invoice) => invoice.customerId === customer.id);
    const open = invoices.filter((invoice) => OPEN_STATUSES.includes(invoice.status));
    const overdue = open.filter((invoice) => daysBetween(asOf, invoice.dueDate) > 0);

    const oldestDays = overdue.reduce(
      (oldest, invoice) => Math.max(oldest, daysBetween(asOf, invoice.dueDate)),
      0,
    );
    const health = healthFor(overdue.length > 0 ? oldestDays : null);

    const touches: CrmTouch[] = [];
    for (const event of dataset.chaseEvents) {
      if (!invoices.some((invoice) => invoice.id === event.invoiceId)) continue;
      if (event.status !== 'sent') continue;
      touches.push({
        label: `${chaseLabel(event.rung)} sent`,
        date: event.approvedAt ?? event.createdAt,
      });
    }
    for (const payment of dataset.payments) {
      if (!invoices.some((invoice) => invoice.id === payment.invoiceId)) continue;
      touches.push({ label: 'Payment received', date: payment.date });
    }
    touches.sort((a, b) => (a.date < b.date ? 1 : -1));

    // The next ladder step that has not been sent yet, across open overdue invoices.
    let nextFollowUp: CrmFollowUp | null = null;
    for (const invoice of overdue) {
      const sent = dataset.chaseEvents
        .filter((event) => event.invoiceId === invoice.id && event.status === 'sent')
        .map((event) => event.rung);
      const pending = LADDER.find((rung) => !sent.includes(rung.rung));
      if (!pending) continue;
      const date = addDays(invoice.dueDate, pending.triggerDay);
      if (nextFollowUp === null || date < nextFollowUp.date) {
        nextFollowUp = {
          label: chaseLabel(pending.rung),
          date,
          late: date < asOf,
        };
      }
    }

    const invoiceNumbers = new Set(invoices.map((invoice) => invoice.number));
    const chases: CrmChase[] = audit
      .filter((entry) => entry.targetType === 'invoice' && invoiceNumbers.has(entry.targetId))
      .filter((entry) => entry.action.startsWith('chase.'))
      .map((entry) => ({
        id: entry.id,
        label: AUDIT_LABEL[entry.action] ?? entry.action,
        detail: entry.detail,
        at: entry.at,
      }))
      .sort((a, b) => (a.at < b.at ? 1 : -1));

    const contact: CrmContact = {
      id: customer.id,
      name: customer.name,
      contactName: customer.contactName,
      phone: customer.phone,
      email: customer.email,
      area: customer.area,
      openBalance: open.reduce((sum, invoice) => sum + invoice.amount, 0),
      overdueAmount: overdue.reduce((sum, invoice) => sum + invoice.amount, 0),
      health,
      lastTouch: touches[0] ?? null,
      nextFollowUp,
      invoices: invoices
        .map((invoice) => ({
          id: invoice.id,
          number: invoice.number,
          amount: invoice.amount,
          issuedDate: invoice.issuedDate,
          dueDate: invoice.dueDate,
          status: invoice.status,
          daysOverdue:
            invoice.status !== 'paid' && daysBetween(asOf, invoice.dueDate) > 0
              ? daysBetween(asOf, invoice.dueDate)
              : null,
        }))
        .sort((a, b) => (a.issuedDate < b.issuedDate ? 1 : -1)),
      chases,
    };

    return contact;
  });

  const rank: Record<ClientHealth, number> = { overdue: 0, watch: 1, current: 2 };

  return rows.sort((a, b) => {
    if (rank[a.health] !== rank[b.health]) return rank[a.health] - rank[b.health];
    if (a.overdueAmount !== b.overdueAmount) return b.overdueAmount - a.overdueAmount;
    return b.openBalance - a.openBalance;
  });
}

export function crmTotals(contacts: CrmContact[]): {
  openBalance: number;
  overdueAmount: number;
  current: number;
  watch: number;
  overdue: number;
} {
  return {
    openBalance: contacts.reduce((sum, contact) => sum + contact.openBalance, 0),
    overdueAmount: contacts.reduce((sum, contact) => sum + contact.overdueAmount, 0),
    current: contacts.filter((contact) => contact.health === 'current').length,
    watch: contacts.filter((contact) => contact.health === 'watch').length,
    overdue: contacts.filter((contact) => contact.health === 'overdue').length,
  };
}

export { HEALTH_LABEL, HELPER };
