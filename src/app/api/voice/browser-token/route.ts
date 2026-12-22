import { createHmac, randomUUID } from 'node:crypto';
import { resolveTwilioVoice } from '@/lib/voice/voices';

export const dynamic = 'force-dynamic';

/**
 * Browser-call fallback: Twilio Voice JS SDK (WebRTC) to ConversationRelay.
 * No PSTN leg, no +1 destination, so the Primary Compliance Profile gate on
 * outbound phone calls does not apply. Disabled until env vars are set:
 *   TWILIO_ACCOUNT_SID, TWILIO_API_KEY_SID, TWILIO_API_KEY_SECRET,
 *   TWILIO_TWIML_APP_SID, VOICE_TRIGGER_CODE, RESEND_API_KEY, EMAIL_FROM
 * Same truth rule as the phone trigger: the notice email is sent first and
 * the access token is only issued after Resend accepts it.
 */

const REQUIRED = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_API_KEY_SID',
  'TWILIO_API_KEY_SECRET',
  'TWILIO_TWIML_APP_SID',
  'VOICE_TRIGGER_CODE',
  'RESEND_API_KEY',
  'EMAIL_FROM',
] as const;

const MAX_PER_DAY = 12;
const MAX_PER_IP = 3;
const MAX_WRONG_CODES = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
type Guard = { day: string; total: number; perIp: Map<string, number>; wrong: Map<string, { count: number; lockedUntil: number }> };
const g = globalThis as unknown as { __browserVoiceGuard?: Guard };
function guard(): Guard {
  const day = new Date().toISOString().slice(0, 10);
  if (!g.__browserVoiceGuard || g.__browserVoiceGuard.day !== day) {
    g.__browserVoiceGuard = { day, total: 0, perIp: new Map(), wrong: g.__browserVoiceGuard?.wrong ?? new Map() };
  }
  return g.__browserVoiceGuard;
}
function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}
function missingEnv(): string[] {
  return REQUIRED.filter((name) => !process.env[name]);
}

function b64url(input: string): string {
  return Buffer.from(input).toString('base64url');
}

/** Twilio AccessToken (HS256 JWT) signed with the API key secret. */
function accessToken(identity: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { typ: 'JWT', alg: 'HS256', cty: 'twilio-fpa;v=1' };
  const payload = {
    jti: `${process.env.TWILIO_API_KEY_SID}-${now}`,
    iss: process.env.TWILIO_API_KEY_SID,
    sub: process.env.TWILIO_ACCOUNT_SID,
    iat: now,
    exp: now + 3600,
    grants: {
      identity,
      voice: {
        incoming: { allow: false },
        outgoing: { application_sid: process.env.TWILIO_TWIML_APP_SID },
      },
    },
  };
  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const signature = createHmac('sha256', process.env.TWILIO_API_KEY_SECRET as string)
    .update(unsigned)
    .digest('base64url');
  return `${unsigned}.${signature}`;
}

export async function GET(): Promise<Response> {
  const missing = missingEnv();
  return Response.json({
    enabled: missing.length === 0,
    missing,
    note:
      missing.length === 0
        ? 'Browser calling configured. POST with owner approval code and email: notice email sends first, then a short-lived voice token is issued.'
        : 'Browser calling disabled until Twilio API key and TwiML App env vars are set. Nothing can be sent or connected.',
  });
}

export async function POST(request: Request): Promise<Response> {
  const missing = missingEnv();
  if (missing.length > 0) {
    return Response.json(
      { ok: false, enabled: false, missing, error: 'Browser calling is not configured yet.' },
      { status: 503 },
    );
  }

  let body: { email?: string; code?: string; approved?: boolean; voice?: string } = {};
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

  if (state.total >= MAX_PER_DAY) {
    return Response.json({ ok: false, error: 'Daily demo call limit reached.' }, { status: 429 });
  }
  if ((state.perIp.get(ip) ?? 0) >= MAX_PER_IP) {
    return Response.json({ ok: false, error: 'Demo call limit for this connection reached.' }, { status: 429 });
  }
  const email = (body.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json(
      { ok: false, error: 'Enter the email the overdue notice should go to. It is sent before the call.' },
      { status: 400 },
    );
  }
  const voice = resolveTwilioVoice(body.voice ?? process.env.TWILIO_VOICE);
  const origin = new URL(request.url).origin;

  // Step 1: real notice email via Resend. No email, no token, no call.
  let emailRes: Response;
  try {
    emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [email],
        subject: 'Reminder: invoice NP-1001 for $6,850 (BackOffice GTA demo)',
        text: [
          'Hi there,',
          '',
          "Friendly reminder from NorthPeak Heating and Air's AI assistant: invoice NP-1001 for $6,850 hasn't been paid yet, it's 97 days overdue.",
          '',
          `Demo payment link (no real payment is taken): ${origin}/money`,
          '',
          'A short reminder call in your browser follows this email. On the call you can choose to pay from this link, tell us a date that works, or flag it to Dan if something looks off.',
          '',
          'This is a BackOffice GTA demo with fictional invoice data. No money is owed.',
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return Response.json(
      { ok: false, emailSent: false, error: 'Notice email could not be sent, so no call was started.' },
      { status: 502 },
    );
  }
  const emailData = (await emailRes.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!emailRes.ok || !emailData.id) {
    return Response.json(
      {
        ok: false,
        emailSent: false,
        error: `Notice email could not be sent, so no call was started.${emailData.message ? ` Resend: ${String(emailData.message).slice(0, 200)}` : ''}`,
      },
      { status: 502 },
    );
  }

  // Step 2: short-lived voice token for one browser call.
  state.total += 1;
  state.perIp.set(ip, (state.perIp.get(ip) ?? 0) + 1);
  const identity = `judge-${randomUUID().slice(0, 8)}`;
  return Response.json({
    ok: true,
    emailSent: true,
    token: accessToken(identity),
    identity,
    voice: voice.id,
    note: 'Notice email sent. Connecting your browser call.',
  });
}
