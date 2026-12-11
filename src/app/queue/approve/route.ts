import { approveDraft } from '@/lib/data/queue-store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const form = await request.formData();
  const id = String(form.get('draftId') ?? '');
  if (id) await approveDraft(id);
  return new Response(null, { status: 303, headers: { Location: '/queue' } });
}
