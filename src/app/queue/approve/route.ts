import { approveDraft, queueCookieFrom, queueCookieHeader } from '@/lib/data/queue-store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const form = await request.formData();
  const id = String(form.get('draftId') ?? '');
  const result = id
    ? await approveDraft(id, queueCookieFrom(request))
    : null;

  const headers = new Headers({ Location: '/queue' });
  if (result?.changed) headers.append('Set-Cookie', queueCookieHeader(result.state));
  return new Response(null, { status: 303, headers });
}
