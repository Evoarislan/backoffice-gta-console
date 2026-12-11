import { runNightlyAgents } from '@/lib/data/queue-store';

export const dynamic = 'force-dynamic';

export async function POST(): Promise<Response> {
  await runNightlyAgents();
  return new Response(null, { status: 303, headers: { Location: '/queue' } });
}
