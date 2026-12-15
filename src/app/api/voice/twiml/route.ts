import { DEMO_COMPANY } from '@/lib/data/company';
import { openingLine, optionsLine, type VoiceContext } from '@/lib/voice/script';
import { resolveTwilioVoice } from '@/lib/voice/voices';

export const dynamic = 'force-dynamic';

/**
 * Twilio voice webhook stub. Point a Twilio number at POST /api/voice/twiml
 * and it answers with Conversation Relay TwiML. No credentials are read and
 * no external call is made here. Set TWILIO_RELAY_WSS_URL to the public
 * websocket bridge when live calling is approved; until then the relay URL
 * is derived from the request host so the shape can be inspected for free.
 *
 * Env used later, none required today:
 *   TWILIO_NUMBER        the caller number bought with promo credits
 *   TWILIO_RELAY_WSS_URL public wss bridge that forwards to /api/voice/relay
 *   TWILIO_VOICE         allowlisted voice id, ?voice= query wins, default Aoede
 */

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function contextFrom(params: URLSearchParams): VoiceContext {
  return {
    companyName: params.get('company') ?? DEMO_COMPANY.name,
    ownerFirstName: params.get('owner') ?? DEMO_COMPANY.ownerName.split(' ')[0],
    contactFirstName: params.get('contact') ?? 'there',
    customerName: params.get('customer') ?? 'your company',
    invoiceNumber: params.get('invoice') ?? 'on file',
    amountLabel: params.get('amount') ?? 'the amount on the invoice',
    issuedLabel: params.get('issued') ?? 'recently',
    dueStatusLabel: params.get('dueStatus') ?? "it's overdue",
    callbackNumber: process.env.TWILIO_NUMBER ?? 'the number on your invoice',
  };
}

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const params = new URLSearchParams(url.searchParams);

  if (request.method === 'POST') {
    try {
      const form = await request.formData();
      for (const [key, value] of form.entries()) {
        if (typeof value === 'string' && !params.has(key)) params.set(key, value);
      }
    } catch {
      // A bare POST with no form body still returns valid TwiML.
    }
  }

  const ctx = contextFrom(params);
  const voice = resolveTwilioVoice(params.get('voice') ?? process.env.TWILIO_VOICE);
  const relayUrl =
    process.env.TWILIO_RELAY_WSS_URL ??
    `wss://${url.host}/api/voice/relay`;

  const twiml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    `  <Connect action="${escapeXml(new URL('/api/voice/outcome', url).toString())}">`,
    // welcomeGreeting carries the full opening so Twilio speaks instantly;
    // the relay setup handler records it but does not repeat it.
    `    <ConversationRelay url="${escapeXml(relayUrl)}" welcomeGreeting="${escapeXml(`${openingLine(ctx)} ${optionsLine(ctx)}`)}" welcomeGreetingInterruptible="any" language="en-US" ttsProvider="${voice.provider}" voice="${voice.twilioVoice}" transcriptionProvider="Google" speechModel="telephony" dtmfDetection="true" interruptible="speech" hints="payment link, promise date, dispute, already paid">`,
    `      <Parameter name="company" value="${escapeXml(ctx.companyName)}" />`,
    `      <Parameter name="owner" value="${escapeXml(ctx.ownerFirstName)}" />`,
    `      <Parameter name="contact" value="${escapeXml(ctx.contactFirstName)}" />`,
    `      <Parameter name="customer" value="${escapeXml(ctx.customerName)}" />`,
    `      <Parameter name="invoice" value="${escapeXml(ctx.invoiceNumber)}" />`,
    `      <Parameter name="amount" value="${escapeXml(ctx.amountLabel)}" />`,
    `      <Parameter name="issued" value="${escapeXml(ctx.issuedLabel)}" />`,
    `      <Parameter name="dueStatus" value="${escapeXml(ctx.dueStatusLabel)}" />`,
    `      <Parameter name="callback" value="${escapeXml(ctx.callbackNumber)}" />`,
    '    </ConversationRelay>',
    '  </Connect>',
    '</Response>',
  ].join('\n');

  return new Response(twiml, {
    headers: { 'Content-Type': 'text/xml; charset=utf-8' },
  });
}

export const GET = handle;
export const POST = handle;
