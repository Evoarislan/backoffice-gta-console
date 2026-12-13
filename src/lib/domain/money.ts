import { addDays, daysBetween, formatShortDate, monthName, startOfMonth } from '../date';
import type {
  AgingBucket,
  ChaseEvent,
  Expense,
  ExpenseCategory,
  Invoice,
  InvoiceCategory,
  InvoiceStatus,
  LadderRung,
  MoneyBoard,
  NextRung,
  OverdueRow,
  Payment,
} from './types';

/** The chase ladder. A rung comes due at this many days past the invoice due date. */
export const LADDER: LadderRung[] = [
  { rung: 1, label: 'Friendly', triggerDay: 7 },
  { rung: 2, label: 'Firm', triggerDay: 21 },
  { rung: 3, label: 'Escalation', triggerDay: 45 },
];

const OPEN_STATUSES: InvoiceStatus[] = ['sent', 'current', 'overdue', 'escalated'];

const INVOICE_CATEGORIES: InvoiceCategory[] = [
  'install',
  'repair',
  'maintenance',
  'emergency call',
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'parts',
  'subcontractor',
  'fuel',
  'insurance',
  'software',
];

function isOpen(invoice: Invoice): boolean {
  return OPEN_STATUSES.includes(invoice.status);
}

function bucketKey(daysOverdue: number): AgingBucket['key'] {
  if (daysOverdue <= 0) return 'current';
  if (daysOverdue <= 30) return 'd1_30';
  if (daysOverdue <= 60) return 'd31_60';
  if (daysOverdue <= 90) return 'd61_90';
  return 'd90_plus';
}

function nextRungFor(
  invoiceId: string,
  daysOverdue: number,
  chaseEvents: ChaseEvent[],
): { next: NextRung | null; sent: ChaseEvent['rung'][] } {
  const sent = chaseEvents
    .filter((event) => event.invoiceId === invoiceId && event.status === 'sent')
    .map((event) => event.rung)
    .sort((a, b) => a - b);

  const pending = LADDER.find((rung) => !sent.includes(rung.rung));
  if (!pending) return { next: null, sent };

  const dueInDays = pending.triggerDay - daysOverdue;
  return {
    next: {
      ...pending,
      dueInDays,
      state: dueInDays > 0 ? 'upcoming' : dueInDays === 0 ? 'today' : 'late',
    },
    sent,
  };
}

export function buildMoneyBoard(input: {
  asOf: string;
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  chaseEvents: ChaseEvent[];
  customerNames: Map<string, { name: string; area: string }>;
}): MoneyBoard {
  const { asOf, invoices, payments, expenses, chaseEvents, customerNames } = input;
  const monthStart = startOfMonth(asOf);
  const inMonth = (date: string): boolean => date >= monthStart && date <= asOf;

  const openInvoices = invoices.filter(isOpen);

  const collectedTotal = payments
    .filter((payment) => inMonth(payment.date))
    .reduce((sum, payment) => sum + payment.amount, 0);
  const collectedCount = payments.filter((payment) => inMonth(payment.date)).length;

  const collectedByWeek: MoneyBoard['collectedByWeek'] = [];
  for (let index = 0; index < 5; index += 1) {
    const start = addDays(monthStart, index * 7);
    if (start > asOf) break;
    const end = addDays(start, 6);
    collectedByWeek.push({
      label: `Week of ${formatShortDate(start)}`,
      total: payments
        .filter((payment) => payment.date >= start && payment.date <= end && inMonth(payment.date))
        .reduce((sum, payment) => sum + payment.amount, 0),
    });
  }

  const outstandingTotal = openInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);

  // Five checkpoints from the first of the month to today. Collected is a
  // running total, so the last point equals the collected figure on the board.
  // Overdue rebuilds the past due balance on each date from the open invoices.
  const monthSpan = Math.max(daysBetween(asOf, monthStart), 1);
  const trendSteps = Math.min(4, monthSpan);
  const trend: MoneyBoard['trend'] = [];
  for (let index = 0; index <= trendSteps; index += 1) {
    const date = addDays(monthStart, Math.round((monthSpan * index) / trendSteps));
    trend.push({
      label: formatShortDate(date),
      collected: payments
        .filter((payment) => inMonth(payment.date) && payment.date <= date)
        .reduce((sum, payment) => sum + payment.amount, 0),
      overdue: openInvoices
        .filter((invoice) => daysBetween(date, invoice.dueDate) > 0)
        .reduce((sum, invoice) => sum + invoice.amount, 0),
    });
  }

  const overdueInvoices = openInvoices
    .map((invoice) => ({
      invoice,
      daysOverdue: daysBetween(asOf, invoice.dueDate),
    }))
    .filter((entry) => entry.daysOverdue > 0);

  const overdueTotal = overdueInvoices.reduce((sum, entry) => sum + entry.invoice.amount, 0);
  const oldestDays = overdueInvoices.reduce(
    (oldest, entry) => Math.max(oldest, entry.daysOverdue),
    0,
  );

  const aging: AgingBucket[] = [
    { key: 'current', label: 'Current', count: 0, total: 0 },
    { key: 'd1_30', label: '1 to 30 days', count: 0, total: 0 },
    { key: 'd31_60', label: '31 to 60 days', count: 0, total: 0 },
    { key: 'd61_90', label: '61 to 90 days', count: 0, total: 0 },
    { key: 'd90_plus', label: '90 plus days', count: 0, total: 0 },
  ];

  for (const invoice of openInvoices) {
    const days = daysBetween(asOf, invoice.dueDate);
    const bucket = aging.find((entry) => entry.key === bucketKey(days));
    if (!bucket) continue;
    bucket.count += 1;
    bucket.total += invoice.amount;
  }

  const invoiceById = new Map(invoices.map((invoice) => [invoice.id, invoice]));

  const revenue = INVOICE_CATEGORIES.map((category) => ({
    category,
    total: payments
      .filter((payment) => {
        if (!inMonth(payment.date)) return false;
        return invoiceById.get(payment.invoiceId)?.category === category;
      })
      .reduce((sum, payment) => sum + payment.amount, 0),
  })).filter((entry) => entry.total > 0);

  const expensesByCategory = EXPENSE_CATEGORIES.map((category) => ({
    category,
    total: expenses
      .filter((expense) => expense.category === category && inMonth(expense.date))
      .reduce((sum, expense) => sum + expense.amount, 0),
  })).filter((entry) => entry.total > 0);

  const revenueTotal = revenue.reduce((sum, entry) => sum + entry.total, 0);
  const expenseTotal = expensesByCategory.reduce((sum, entry) => sum + entry.total, 0);

  const overdueRows: OverdueRow[] = overdueInvoices
    .map(({ invoice, daysOverdue }) => {
      const customer = customerNames.get(invoice.customerId);
      const { next, sent } = nextRungFor(invoice.id, daysOverdue, chaseEvents);
      return {
        invoiceId: invoice.id,
        number: invoice.number,
        customerName: customer?.name ?? 'Unknown customer',
        customerArea: customer?.area ?? '',
        amount: invoice.amount,
        daysOverdue,
        dueDate: invoice.dueDate,
        category: invoice.category,
        nextRung: next,
        rungsSent: sent,
      };
    })
    .sort((a, b) => b.daysOverdue - a.daysOverdue || b.amount - a.amount);

  return {
    asOf,
    monthLabel: monthName(asOf),
    collected: { total: collectedTotal, count: collectedCount },
    outstanding: { total: outstandingTotal, count: openInvoices.length },
    overdue: { total: overdueTotal, count: overdueInvoices.length, oldestDays },
    aging,
    collectedByWeek,
    trend,
    pnl: {
      revenue,
      revenueTotal,
      expenses: expensesByCategory,
      expenseTotal,
      net: revenueTotal - expenseTotal,
    },
    overdueRows,
  };
}
