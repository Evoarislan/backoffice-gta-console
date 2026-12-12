import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = { title: 'Roadmap · BackOffice GTA' };

const NOW = [
  {
    title: 'Money board',
    body: 'Money collected this month, outstanding, overdue, the aging spread and profit and loss, all in Canadian dollars.',
  },
  {
    title: 'Approval queue',
    body: 'The Chaser drafts each chase step and every draft waits for your yes. You approve or reject one draft at a time.',
  },
  {
    title: 'Three step chase ladder',
    body: 'Rung 1 is an email, rung 2 a short text message, rung 3 a polite call script. The draft matches the channel.',
  },
  {
    title: 'Approval gate and audit log',
    body: 'A draft can only move from drafted to approved or rejected, and from approved to sent. The audit log records every decision and names the channel.',
  },
  {
    title: 'Clients, pipeline and reports',
    body: 'Twenty two client accounts, the job pipeline from lead to invoiced, and a print friendly report you can take to a meeting.',
  },
  {
    title: 'Photo invoice capture',
    body: 'Photograph a paper invoice, type the details and save them to a captured list. You confirm every field.',
  },
];

const NEXT = [
  {
    title: 'Owner login',
    body: 'Each owner signs in to their own company, so the queue and the audit log belong to one business.',
  },
  {
    title: 'Jobber and QuickBooks read access',
    body: 'The console reads jobs and invoices from the tools you already use, so nobody retypes a customer.',
  },
  {
    title: 'Approved sends by email and text',
    body: 'An approved draft goes out through a real mailbox and a real text provider, and the audit log records what left and when.',
  },
  {
    title: 'Automated calls after approval',
    body: 'After you approve a call script, the call is placed and the outcome comes back to the queue.',
  },
];

const LATER = [
  {
    title: 'Photo reading automation',
    body: 'Read the customer, the amount, the invoice number and the due date from the photo, then show them for your check before saving.',
  },
  {
    title: 'Payment links',
    body: 'Put a payment link in each chase message so the customer can pay in one tap.',
  },
  {
    title: 'Multi-location',
    body: 'Run more than one shop or more than one trade under one login, with a separate queue for each.',
  },
];

function Stage({
  id,
  label,
  title,
  note,
  items,
}: {
  id: string;
  label: string;
  title: string;
  note: string;
  items: { title: string; body: string }[];
}) {
  return (
    <section className="roadmap-stage" aria-labelledby={id}>
      <header className="roadmap-head">
        <span className="roadmap-badge">{label}</span>
        <div>
          <h2 className="section-title" id={id}>
            {title}
          </h2>
          <p className="section-sub">{note}</p>
        </div>
      </header>

      <div className="roadmap-list">
        {items.map((item) => (
          <article className="card roadmap-item" key={item.title}>
            <h3 className="roadmap-item-title">{item.title}</h3>
            <p className="roadmap-body">{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function RoadmapPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Roadmap"
        title="What works today and what comes next"
        lede="Plain stages, in the order we plan to build them. No dates are promised. Each stage ships when it is ready and checked."
        aside={<span className="chip">Demo company</span>}
      />

      <Stage
        id="roadmap-now"
        label="Now"
        title="Live today"
        note="Working in this demo build."
        items={NOW}
      />
      <Stage
        id="roadmap-next"
        label="Next"
        title="Next up"
        note="The next things we plan to build. Not built yet."
        items={NEXT}
      />
      <Stage
        id="roadmap-later"
        label="Later"
        title="Later"
        note="Ideas we like, after the next stage lands."
        items={LATER}
      />

      <p className="roadmap-footnote">
        Payments, email and text messages are simulated in this demo. The console makes no outside
        calls.
      </p>
    </div>
  );
}
