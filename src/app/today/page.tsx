import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getQueueView } from '@/lib/data/queue-store';
import { getMoneyBoard } from '@/lib/data/repo';
import { formatDate } from '@/lib/date';
import { formatCad, plural } from '@/lib/format';

export const metadata = { title: 'Today · BackOffice GTA' };
export const dynamic = 'force-dynamic';

export default async function TodayPage() {
  const [board, queue] = await Promise.all([getMoneyBoard(), getQueueView()]);
  const waiting = queue.drafts.filter((draft) => draft.status === 'drafted').length;

  const actions = [
    {
      href: '/queue',
      title: `${waiting} ${plural(waiting, 'chase')} waiting on you`,
      body: 'Approve or reject each draft. Nothing sends without your yes.',
      cta: 'Open Chase',
    },
    {
      href: '/money',
      title: `${formatCad(board.overdue.total)} overdue`,
      body: `${board.overdue.count} invoices, oldest ${board.overdue.oldestDays} days. See aging, charts, and what to chase next.`,
      cta: 'Open Money',
    },
    {
      href: '/capture',
      title: 'Snap a paper invoice',
      body: 'Photo in, confirm the details, it joins the chase ladder.',
      cta: 'Capture invoice',
    },
    {
      href: '/finder',
      title: 'New clients worth pitching',
      body: 'Trades companies showing invoicing pain, pitch drafted, waiting on your approval.',
      cta: 'Open Find Clients',
    },
  ];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Today"
        title="What needs you today"
        lede={`Approvals first, then the money. ${DEMO_COMPANY.name}, demo data.`}
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatDate(board.asOf)}</span>
          </>
        }
      />

      <section className="today-hero" aria-label="Today summary">
        <div>
          <span className="today-hero-label">Waiting on your approval</span>
          <strong>{waiting}</strong>
          <span>chase drafts in the queue</span>
        </div>
        <div>
          <span className="today-hero-label">Overdue</span>
          <strong>{formatCad(board.overdue.total)}</strong>
          <span>
            {board.overdue.count} invoices · oldest {board.overdue.oldestDays} days
          </span>
        </div>
        <div>
          <span className="today-hero-label">Collected this month</span>
          <strong>{formatCad(board.collected.total)}</strong>
          <span>{board.collected.count} payments in</span>
        </div>
      </section>

      <section className="today-grid" aria-label="Next actions">
        {actions.map((action) => (
          <article key={action.href} className="today-card">
            <h2>{action.title}</h2>
            <p>{action.body}</p>
            <Link href={action.href}>{action.cta}</Link>
          </article>
        ))}
      </section>
    </div>
  );
}
