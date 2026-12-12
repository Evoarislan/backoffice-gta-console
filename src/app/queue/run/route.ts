import { queueCookieFrom, queueCookieHeader, runNightlyAgents } from '@/lib/data/queue-store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const result = await runNightlyAgents(queueCookieFrom(request));

  const headers = new Headers({ Location: '/queue' });
  if (result.changed) headers.append('Set-Cookie', queueCookieHeader(result.state));
  return new Response(null, { status: 303, headers });
}
