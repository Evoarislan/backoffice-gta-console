import { DEMO_COMPANY } from '@/lib/data/company';
import {
  openingLine,
  outcomeRecord,
  relayReply,
  type VoiceContext,
} from '@/lib/voice/script';

export const dynamic = 'force-dynamic';

/**
 * Conversation Relay message stub.
 *
 * Real Conversation Relay talks over a websocket. This HTTP endpoint accepts
 * the same JSON message shapes (setup, prompt, dtmf, interrupt, error) and
 * returns the same JSON reply shape ({ type: "text", token, last }), so the
 * script and guardrails can be tested today with zero spend. The websocket
 * bridge added with promo credits forwards messages here unchanged.
 *
 * No credentials are read, no external service is called, and an outcome is
 * reported back in the reply instead of being written anywhere silently.
 */

interface RelayMessage {
  type?: string;
  voicePrompt?: string;
  digit?: string;
  customParameters?: Record<string, string>;
  [key: string]: unknown;
}

function contextFrom(params: Record<string, string> = {}): VoiceContext {
  return {
    companyName: params.company ?? DEMO_COMPANY.name,
    ownerFirstName: params.owner ?? DEMO_COMPANY.ownerName.split(' ')[0],
    contactFirstName: params.contact ?? 'there',
    customerName: params.customer ?? 'your company',
    invoiceNumber: params.invoice ?? 'on file',
    amountLabel: params.amount ?? 'the amount on the invoice',
    issuedLabel: params.issued ?? 'recently',
    dueStatusLabel: params.dueStatus ?? "it's overdue",
    callbackNumber: process.env.TWILIO_NUMBER ?? 'the number on your invoice',
  };
}

function textReply(token: string, extra: Record<string, unknown> = {}): Response {
  return Response.json({ type: 'text', token, last: true, ...extra });
}

export async function POST(request: Request): Promise<Response> {
  let message: RelayMessage = {};
  try {
    message = (await request.json()) as RelayMessage;
  } catch {
    return Response.json(
      { type: 'error', detail: 'Expected a JSON Conversation Relay message.' },
      { status: 400 },
    );
  }

  const ctx = contextFrom(message.customParameters);

  switch (message.type) {
    case 'setup':
      return textReply(openingLine(ctx));
    case 'prompt': {
      const reply = relayReply(ctx, message.voicePrompt ?? '');
      if (!reply.outcome) return textReply(reply.text);
      const record = outcomeRecord(ctx, reply.outcome);
      return textReply(reply.text, {
        outcome: reply.outcome,
        audit: record.audit,
        followUp: record.followUp,
        end: true,
      });
    }
    case 'dtmf': {
      const digit = message.digit ?? '';
      const heard =
        digit === '1'
          ? 'text me the payment link'
          : digit === '3'
            ? 'something looks wrong'
            : digit === '0'
              ? 'stop calling me'
              : '';
      if (!heard) {
        return textReply(
          'Press 1 for a payment link by text, 3 if something looks wrong, or 0 to stop automated calls.',
        );
      }
      const reply = relayReply(ctx, heard);
      const record = reply.outcome ? outcomeRecord(ctx, reply.outcome) : null;
      return textReply(reply.text, {
        outcome: reply.outcome,
        audit: record?.audit ?? null,
        followUp: record?.followUp ?? null,
        end: Boolean(reply.outcome),
      });
    }
    case 'interrupt':
      return textReply('Sorry, go ahead. I am listening.');
    case 'error':
      return textReply(
        `Sorry, something went wrong on my side. ${ctx.ownerFirstName} will follow up personally. Bye for now.`,
        { outcome: 'dispute', end: true },
      );
    default:
      return Response.json(
        { type: 'error', detail: `Unknown relay message type: ${String(message.type)}` },
        { status: 400 },
      );
  }
}

export async function GET(): Promise<Response> {
  return Response.json({
    service: 'BackOffice GTA Voice Chaser relay stub',
    accepts: ['setup', 'prompt', 'dtmf', 'interrupt', 'error'],
    note: 'POST a Conversation Relay JSON message. No live call is placed.',
  });
}
