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

// Guardrails (best-effort in-memory; resets on cold start): protects the
// owner's verified caller ID and promo balance from code leakage.
const MAX_CALLS_PER_DAY = 12;
const MAX_CALLS_PER_NUMBER = 3;
const MAX_WRONG_CODES = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
type Guard = { day: string; total: number; perNumber: Map<string, number>; wrong: Map<string, { count: number; lockedUntil: number }> };
const g = globalThis as unknown as { __voiceGuard?: Guard };
function guard(): Guard {
  const day = new Date().toISOString().slice(0, 10);
  if (!g.__voiceGuard || g.__voiceGuard.day !== day) {
    g.__voiceGuard = { day, total: 0, perNumber: new Map(), wrong: g.__voiceGuard?.wrong ?? new Map() };
  }
  return g.__voiceGuard;
}
function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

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
  const state = guard();
  const ip = clientIp(request);
  const wrong = state.wrong.get(ip);
  if (wrong && wrong.lockedUntil > Date.now()) {
    return Response.json({ ok: false, error: 'Too many wrong codes. Try again later.' }, { status: 429 });
  }
  if (!body.code || body.code !== process.env.VOICE_TRIGGER_CODE) {
    const count = (wrong?.count ?? 0) + 1;
    state.wrong.set(ip, { count, lockedUntil: count >= MAX_WRONG_CODES ? Date.now() + LOCKOUT_MS : 0 });
    return Response.json({ ok: false, error: 'Invalid approval code.' }, { status: 403 });
  }
  state.wrong.delete(ip);
  const phone = (body.phone ?? '').replace(/[\s()-]/g, '');
  if (!/^\+1\d{10}$/.test(phone)) {
    return Response.json(
      { ok: false, error: 'Enter a North American number like +1 416 555 0100.' },
      { status: 400 },
    );
  }

  if (state.total >= MAX_CALLS_PER_DAY) {
    return Response.json({ ok: false, error: 'Daily demo call limit reached.' }, { status: 429 });
  }
  if ((state.perNumber.get(phone) ?? 0) >= MAX_CALLS_PER_NUMBER) {
    return Response.json({ ok: false, error: 'Demo call limit for this number reached.' }, { status: 429 });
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
    TimeLimit: '180',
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
  state.total += 1;
  state.perNumber.set(phone, (state.perNumber.get(phone) ?? 0) + 1);
  return Response.json({ ok: true, callSid: data.sid, voice: voice.id, note: 'Call placed. Answer and try interrupting.' });
}
