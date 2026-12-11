import { torontoToday } from '../date';
import { buildMoneyBoard } from '../domain/money';
import type { Dataset, MoneyBoard } from '../domain/types';
import { buildDemoDataset } from './demo-company';
import { loadDatasetFromDb } from '../db/postgres';

/**
 * One place that decides where the numbers come from.
 * Postgres when DATABASE_URL is set, the seeded demo dataset otherwise.
 * Sprint 2 screens plug in here.
 */
export async function getDataset(asOf: string): Promise<Dataset> {
  const fromDb = await loadDatasetFromDb();
  if (fromDb && fromDb.invoices.length > 0) return fromDb;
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
