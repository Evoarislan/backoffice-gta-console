import { torontoToday } from '../date';
import { buildMoneyBoard } from '../domain/money';
import type { Dataset, MoneyBoard } from '../domain/types';
import { buildDemoDataset } from './demo-company';

/**
 * One place that decides where the numbers come from.
 * The app serves the seeded demo dataset, so the same figures appear in every
 * environment. The Workers build cannot open a direct Postgres socket, so the
 * database stays a seeding target only (see scripts/seed-db.ts).
 */
export async function getDataset(asOf: string): Promise<Dataset> {
  return buildDemoDataset(asOf);
}

export async function getMoneyBoard(): Promise<MoneyBoard> {
  const asOf = torontoToday();
  const dataset = await getDataset(asOf);

  return buildMoneyBoard({
    asOf,
    invoices: dataset.invoices,
    payments: dataset.payments,
    expenses: dataset.expenses,
    chaseEvents: dataset.chaseEvents,
    customerNames: new Map(
      dataset.customers.map((customer) => [
        customer.id,
        { name: customer.name, area: customer.area },
      ]),
    ),
  });
}
