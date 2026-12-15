export const dynamic = 'force-dynamic';

/**
 * Outcome writeback receiver.
 * Twilio POSTs here twice: the <Connect action> callback with HandoffData
 * (the relay's end payload: outcome, audit line, CRM follow-up, transcript)
 * and the call StatusCallback. Today it parses, logs, and hangs up cleanly.
 * Pilot writeback plan: insert into Supabase voice_outcomes, append the audit
 * line to the owner audit log, set CRM next follow-up, and draft the owner
 * summary for approval. See docs in the submission package.
 */

export async function GET(): Promise<Response> {
  return Response.json({
    service: 'BackOffice GTA voice outcome receiver',
    accepts: ['Connect action HandoffData', 'call StatusCallback'],
    writeback: 'audit log + CRM follow-up + owner summary (pilot: Supabase)',
  });
}

export async function POST(request: Request): Promise<Response> {
  let handoff: Record<string, unknown> | null = null;
  let callStatus = '';
  try {
    const form = await request.formData();
    callStatus = String(form.get('CallStatus') ?? '');
    const raw = form.get('HandoffData');
    if (typeof raw === 'string' && raw) {
      handoff = JSON.parse(raw) as Record<string, unknown>;
    }
  } catch {
    // Malformed callback still gets a clean hangup below.
  }
  if (handoff) {
    console.log(
      'voice outcome',
      JSON.stringify({
        outcome: handoff.outcome,
        invoice: handoff.invoice,
        audit: handoff.audit,
        followUp: handoff.followUp,
        turns: handoff.turns,
        interruptions: handoff.interruptions,
      }),
    );
  } else if (callStatus) {
    console.log('voice call status', callStatus);
  }
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n<Response><Hangup/></Response>',
    { headers: { 'Content-Type': 'text/xml; charset=utf-8' } },
  );
}
