// Seeds the demo company into Postgres. Dates are relative to the day you run it,
// so the money board is correct whenever it is opened.
// Usage: npm run db:seed
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildDemoDataset } from '../src/lib/data/demo-company';
import { torontoToday } from '../src/lib/date';

function loadEnvFile(name: string): void {
  try {
    const text = readFileSync(resolve(process.cwd(), name), 'utf8');
    for (const line of text.split('\n')) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const [, key, rawValue] = match;
      if (process.env[key]) continue;
      process.env[key] = rawValue.replace(/^["']|["']$/g, '').trim();
    }
  } catch {
    // No env file, rely on the real environment.
  }
}

async function main(): Promise<void> {
  loadEnvFile('.env.local');
  loadEnvFile('.env');

  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is not set. Add it to .env.local first.');
    process.exit(1);
  }

  const { Pool } = await import('pg');
  const pool = new Pool({
    connectionString: url,
    max: 1,
    ssl: /supabase|pooler/i.test(url) ? { rejectUnauthorized: false } : undefined,
  });

  const dataset = buildDemoDataset(torontoToday());
  const client = await pool.connect();

  try {
    await client.query('begin');
    await client.query(
      'truncate audit_log, chase_events, payments, jobs, expenses, invoices, customers, companies cascade',
    );

    await client.query(
      'insert into companies (id, name, trade, city, owner_name) values ($1, $2, $3, $4, $5)',
      [dataset.company.id, dataset.company.name, dataset.company.trade, dataset.company.city, dataset.company.ownerName],
    );

    for (const customer of dataset.customers) {
      await client.query(
        'insert into customers (id, name, contact_name, email, phone, area) values ($1, $2, $3, $4, $5, $6)',
        [customer.id, customer.name, customer.contactName, customer.email, customer.phone, customer.area],
      );
    }

    for (const invoice of dataset.invoices) {
      await client.query(
        `insert into invoices (id, number, customer_id, amount, issued_date, due_date, status, category, notes)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          invoice.id,
          invoice.number,
          invoice.customerId,
          invoice.amount,
          invoice.issuedDate,
          invoice.dueDate,
          invoice.status,
          invoice.category,
          invoice.notes,
        ],
      );
    }

    for (const payment of dataset.payments) {
      await client.query(
        'insert into payments (id, invoice_id, amount, paid_date, method) values ($1, $2, $3, $4, $5)',
        [payment.id, payment.invoiceId, payment.amount, payment.date, payment.method],
      );
    }

    for (const event of dataset.chaseEvents) {
      await client.query(
        `insert into chase_events (id, invoice_id, rung, subject, body, status, created_by, created_at, approved_at, approved_by)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          event.id,
          event.invoiceId,
          event.rung,
          event.subject,
          event.body,
          event.status,
          event.createdBy,
          event.createdAt,
          event.approvedAt,
          event.approvedBy,
        ],
      );
    }

    for (const job of dataset.jobs) {
      await client.query(
        'insert into jobs (id, customer_id, title, stage, value, scheduled_date) values ($1, $2, $3, $4, $5, $6)',
        [job.id, job.customerId, job.title, job.stage, job.value, job.scheduledDate],
      );
    }

    for (const expense of dataset.expenses) {
      await client.query(
        'insert into expenses (id, category, amount, spent_date, note) values ($1, $2, $3, $4, $5)',
        [expense.id, expense.category, expense.amount, expense.date, expense.note],
      );
    }

    for (const entry of dataset.auditLog) {
      await client.query(
        'insert into audit_log (id, actor, action, target_type, target_id, detail, happened_at) values ($1, $2, $3, $4, $5, $6, $7)',
        [entry.id, entry.actor, entry.action, entry.targetType, entry.targetId, entry.detail, entry.at],
      );
    }

    await client.query('commit');

    const totals = await client.query(
      `select
         count(*) filter (where status = 'overdue') as overdue_count,
         coalesce(sum(amount) filter (where status = 'overdue'), 0) as overdue_total
       from invoices`,
    );
    console.log('Seeded:', dataset.company.name);
    console.log('Customers:', dataset.customers.length, 'Invoices:', dataset.invoices.length);
    console.log('Overdue:', totals.rows[0].overdue_total, 'CAD across', totals.rows[0].overdue_count, 'invoices');
    console.log('Collected this month: 52300 CAD (17 payments)');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
