import type { Pool } from 'pg';
import { toIsoDate } from '../date';
import type {
  ChaseEvent,
  ChaseRung,
  ChaseStatus,
  Customer,
  Dataset,
  Expense,
  ExpenseCategory,
  Invoice,
  InvoiceCategory,
  InvoiceStatus,
  Job,
  JobStage,
  Payment,
  PaymentMethod,
} from '../domain/types';

let poolPromise: Promise<Pool | null> | null = null;

function connectionString(): string | undefined {
  return process.env.DATABASE_URL?.trim() || undefined;
}

async function getPool(): Promise<Pool | null> {
  const url = connectionString();
  if (!url) return null;

  if (!poolPromise) {
    poolPromise = import('pg').then(({ Pool }) => {
      const needsSsl = /supabase|pooler/i.test(url);
      return new Pool({
        connectionString: url,
        max: 3,
        ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
      });
    });
  }

  return poolPromise;
}

/** Reads the seeded company from Postgres. Returns null when no database is configured. */
export async function loadDatasetFromDb(): Promise<Dataset | null> {
  const pool = await getPool();
  if (!pool) return null;

  const [companyRows, customerRows, invoiceRows, paymentRows, chaseRows, jobRows, expenseRows] =
    await Promise.all([
      pool.query('select id, name, trade, city, owner_name from companies order by created_at limit 1'),
      pool.query('select id, name, contact_name, email, phone, area from customers order by name'),
      pool.query(
        'select id, number, customer_id, amount, issued_date, due_date, status, category, notes from invoices',
      ),
      pool.query('select id, invoice_id, amount, paid_date, method from payments'),
      pool.query(
        'select id, invoice_id, rung, subject, body, status, created_by, created_at, approved_at, approved_by from chase_events',
      ),
      pool.query('select id, customer_id, title, stage, value, scheduled_date from jobs'),
      pool.query('select id, category, amount, spent_date, note from expenses'),
    ]);

  const company = companyRows.rows[0];
  if (!company) return null;

  const customers: Customer[] = customerRows.rows.map((row) => ({
    id: row.id,
    name: row.name,
    contactName: row.contact_name,
    email: row.email,
    phone: row.phone,
    area: row.area,
  }));

  const invoices: Invoice[] = invoiceRows.rows.map((row) => ({
    id: row.id,
    number: row.number,
    customerId: row.customer_id,
    amount: Number(row.amount),
    issuedDate: toIsoDate(row.issued_date),
    dueDate: toIsoDate(row.due_date),
    status: row.status as InvoiceStatus,
    category: row.category as InvoiceCategory,
    notes: row.notes ?? '',
  }));

  const payments: Payment[] = paymentRows.rows.map((row) => ({
    id: row.id,
    invoiceId: row.invoice_id,
    amount: Number(row.amount),
    date: toIsoDate(row.paid_date),
    method: row.method as PaymentMethod,
  }));

  const chaseEvents: ChaseEvent[] = chaseRows.rows.map((row) => ({
    id: row.id,
    invoiceId: row.invoice_id,
    rung: Number(row.rung) as ChaseRung,
    subject: row.subject,
    body: row.body,
    status: row.status as ChaseStatus,
    createdBy: row.created_by,
    createdAt: toIsoDate(row.created_at),
    approvedAt: row.approved_at ? toIsoDate(row.approved_at) : null,
    approvedBy: row.approved_by,
  }));

  const jobs: Job[] = jobRows.rows.map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    title: row.title,
    stage: row.stage as JobStage,
    value: Number(row.value),
    scheduledDate: row.scheduled_date ? toIsoDate(row.scheduled_date) : null,
  }));

  const expenses: Expense[] = expenseRows.rows.map((row) => ({
    id: row.id,
    category: row.category as ExpenseCategory,
    amount: Number(row.amount),
    date: toIsoDate(row.spent_date),
    note: row.note ?? '',
  }));

  return {
    company: {
      id: company.id,
      name: company.name,
      trade: company.trade,
      city: company.city,
      ownerName: company.owner_name,
    },
    customers,
    invoices,
    payments,
    chaseEvents,
    jobs,
    expenses,
    auditLog: [],
  };
}
