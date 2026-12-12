import { daysBetween } from '../date';
import type { Customer, Dataset } from './types';

export type ClientHealth = 'current' | 'watch' | 'overdue';

export interface ClientRow {
  id: string;
  name: string;
  area: string;
  contactName: string;
  email: string;
  openBalance: number;
  overdueAmount: number;
  oldestDays: number | null;
  openCount: number;
  overdueCount: number;
  health: ClientHealth;
}

const OPEN_STATUSES = ['sent', 'current', 'overdue', 'escalated'];

/** Past this many days a client counts as overdue, not just on watch. */
export const WATCH_DAYS = 30;

export const HEALTH_LABEL: Record<ClientHealth, string> = {
  current: 'Current',
  watch: 'Watch',
  overdue: 'Overdue',
};

export function healthFor(oldestDays: number | null): ClientHealth {
  if (oldestDays === null) return 'current';
  return oldestDays > WATCH_DAYS ? 'overdue' : 'watch';
}

/** One row per customer, worst overdue first. */
export function buildClientRows(dataset: Dataset, asOf: string): ClientRow[] {
  const openInvoices = dataset.invoices.filter((invoice) =>
    OPEN_STATUSES.includes(invoice.status),
  );

  return dataset.customers
    .map((customer: Customer) => {
      const open = openInvoices.filter((invoice) => invoice.customerId === customer.id);
      const late = open
        .map((invoice) => daysBetween(asOf, invoice.dueDate))
        .filter((days) => days > 0);

      const oldestDays = late.length > 0 ? Math.max(...late) : null;

      return {
        id: customer.id,
        name: customer.name,
        area: customer.area,
        contactName: customer.contactName,
        email: customer.email,
        openBalance: open.reduce((sum, invoice) => sum + invoice.amount, 0),
        overdueAmount: open
          .filter((invoice) => daysBetween(asOf, invoice.dueDate) > 0)
          .reduce((sum, invoice) => sum + invoice.amount, 0),
        oldestDays,
        openCount: open.length,
        overdueCount: late.length,
        health: healthFor(oldestDays),
      };
    })
    .sort((a, b) => {
      const ageA = a.oldestDays ?? -1;
      const ageB = b.oldestDays ?? -1;
      if (ageA !== ageB) return ageB - ageA;
      if (a.overdueAmount !== b.overdueAmount) return b.overdueAmount - a.overdueAmount;
      return b.openBalance - a.openBalance;
    });
}

export function buildClientSummary(rows: ClientRow[]): {
  openBalance: number;
  overdueAmount: number;
  current: number;
  watch: number;
  overdue: number;
  withBalance: number;
} {
  return {
    openBalance: rows.reduce((sum, row) => sum + row.openBalance, 0),
    overdueAmount: rows.reduce((sum, row) => sum + row.overdueAmount, 0),
    current: rows.filter((row) => row.health === 'current').length,
    watch: rows.filter((row) => row.health === 'watch').length,
    overdue: rows.filter((row) => row.health === 'overdue').length,
    withBalance: rows.filter((row) => row.openBalance > 0).length,
  };
}
