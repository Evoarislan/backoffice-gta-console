import { PageHeader } from '@/components/PageHeader';
import { AgingCard } from '@/components/money/AgingCard';
import { CashChart } from '@/components/money/CashChart';
import { KpiRow } from '@/components/money/KpiRow';
import { OverdueTable } from '@/components/money/OverdueTable';
import { PnlCard } from '@/components/money/PnlCard';
import { TrendChart } from '@/components/money/TrendChart';
import { DEMO_COMPANY } from '@/lib/data/company';
import { getMoneyBoard } from '@/lib/data/repo';
import { formatDate } from '@/lib/date';

export const dynamic = 'force-dynamic';

export default async function MoneyPage() {
  const board = await getMoneyBoard();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Money"
        title="Money board"
        lede={`What came in, what is still owed, and what to chase next at ${DEMO_COMPANY.name}.`}
        aside={
          <>
            <span className="chip">Demo company</span>
            <span>As of {formatDate(board.asOf)}</span>
          </>
        }
      />

      <KpiRow board={board} />
      <AgingCard board={board} />
      <CashChart board={board} />
      <TrendChart board={board} />
      <PnlCard board={board} />
      <OverdueTable board={board} />
    </div>
  );
}
