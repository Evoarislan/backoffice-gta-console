// Chaser agent payload. Runs inside a Sandcovery sandbox in live mode,
// or locally in mock mode. Input: JSON on stdin, seeded overdue invoices.
// Output: JSON on stdout, chase drafts plus run evidence. Drafts only.
// Nothing is sent from here; the approval queue is the hard gate.

import { readFileSync } from 'node:fs';
import { hostname } from 'node:os';

const input = JSON.parse(readFileSync(0, 'utf8'));
const runStartedAt = new Date().toISOString();

const rungFor = (daysOverdue, sentRungs) => {
  const due = daysOverdue >= 45 ? 3 : daysOverdue >= 21 ? 2 : daysOverdue >= 7 ? 1 : 0;
  return due > Math.max(0, ...sentRungs) ? due : 0;
};

const templates = {
  1: (inv) => ({
    subject: `Friendly reminder: invoice ${inv.number} for $${inv.amount.toLocaleString('en-CA')}`,
    body: `Hi ${inv.contact}, a quick note that invoice ${inv.number} for $${inv.amount.toLocaleString('en-CA')} was due ${inv.daysOverdue} days ago. If payment is already on its way, thank you and please ignore this. If not, e-transfer works well. Any questions, just reply. Dan, NorthPeak Heating and Air`,
  }),
  2: (inv) => ({
    subject: `Second notice: invoice ${inv.number} is ${inv.daysOverdue} days overdue`,
    body: `Hi ${inv.contact}, invoice ${inv.number} for $${inv.amount.toLocaleString('en-CA')} is now ${inv.daysOverdue} days past due. Please arrange payment this week, or reply with a date we can count on. Dan, NorthPeak Heating and Air`,
  }),
  3: (inv) => ({
    subject: `Escalation: invoice ${inv.number}, $${inv.amount.toLocaleString('en-CA')}, ${inv.daysOverdue} days overdue`,
    body: `Hi ${inv.contact}, invoice ${inv.number} for $${inv.amount.toLocaleString('en-CA')} is ${inv.daysOverdue} days overdue despite earlier reminders. We need payment or a written payment plan within five business days, after which the account goes to collections review and further work is paused. Dan, NorthPeak Heating and Air`,
  }),
};

const drafts = [];
for (const inv of input.invoices) {
  const rung = rungFor(inv.daysOverdue, inv.sentRungs || []);
  if (!rung) continue;
  drafts.push({
    invoice: inv.number,
    customer: inv.customer,
    amount: inv.amount,
    daysOverdue: inv.daysOverdue,
    rung,
    status: 'drafted',
    createdBy: 'chaser-agent',
    ...templates[rung](inv),
  });
}

console.log(JSON.stringify({
  agent: 'chaser',
  runStartedAt,
  runFinishedAt: new Date().toISOString(),
  host: hostname(),
  invoicesChecked: input.invoices.length,
  overdueTotal: input.invoices.reduce((s, i) => s + i.amount, 0),
  drafts,
}, null, 2));
