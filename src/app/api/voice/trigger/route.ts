import { resolveTwilioVoice } from '@/lib/voice/voices';

export const dynamic = 'force-dynamic';

/**
 * Judge / owner call trigger. Safely disabled until every env var is set:
 *   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_NUMBER, VOICE_TRIGGER_CODE
 * No env, no dial. The trigger code is the owner-approval gate: only someone
 * the owner gave the code to can place a call, one call per request, to a
 * number they enter themselves. Demo invoice context only.
 */

const REQUIRED = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_NUMBER',
  'VOICE_TRIGGER_CODE',
] as const;

function missingEnv(): string[] {
  return REQUIRED.filter((name) => !process.env[name]);
}

export async function GET(): Promise<Response> {
  const missing = missingEnv();
  return Response.json({
    enabled: missing.length === 0,
    missing,
    note:
      missing.length === 0
        ? 'Live calling configured. POST with owner approval code to trigger one demo call.'
        : 'Live calling disabled. No number purchased yet, nothing can be dialed.',
  });
}

export async function POST(request: Request): Promise<Response> {
  const missing = missingEnv();
  if (missing.length > 0) {
    return Response.json(
      { ok: false, enabled: false, missing, error: 'Live calling is not configured yet.' },
      { status: 503 },
    );
  }

  let body: { phone?: string; code?: string; approved?: boolean; voice?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: 'Expected JSON.' }, { status: 400 });
  }
  if (!body.approved) {
    return Response.json({ ok: false, error: 'Owner approval required.' }, { status: 400 });
  }
  if (!body.code || body.code !== process.env.VOICE_TRIGGER_CODE) {
    return Response.json({ ok: false, error: 'Invalid approval code.' }, { status: 403 });
  }
  const phone = (body.phone ?? '').replace(/[\s()-]/g, '');
  if (!/^\+1\d{10}$/.test(phone)) {
    return Response.json(
      { ok: false, error: 'Enter a North American number like +1 416 555 0100.' },
      { status: 400 },
    );
  }

  const voice = resolveTwilioVoice(body.voice ?? process.env.TWILIO_VOICE);
  const origin = new URL(request.url).origin;
  const twimlUrl =
    `${origin}/api/voice/twiml?contact=there&customer=your+company` +
    `&invoice=NP-1001&amount=%246%2C850&dueStatus=it%27s+97+days+overdue&voice=${voice.id}`;
  const form = new URLSearchParams({
    To: phone,
    From: process.env.TWILIO_NUMBER as string,
    Url: twimlUrl,
    StatusCallback: `${origin}/api/voice/outcome`,
    StatusCallbackEvent: 'completed',
    Timeout: '25',
  });
  const auth = Buffer.from(
    `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`,
  ).toString('base64');
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Calls.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    },
  );
  const data = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
  if (!res.ok) {
    return Response.json(
      { ok: false, error: data.message ?? 'Twilio rejected the call.' },
      { status: 502 },
    );
  }
  return Response.json({ ok: true, callSid: data.sid, voice: voice.id, note: 'Call placed. Answer and try interrupting.' });
}
