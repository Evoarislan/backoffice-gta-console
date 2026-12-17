import { upgradeWebSocket } from '@vercel/functions';
import type { WebSocket } from 'ws';
import { DEMO_COMPANY } from '@/lib/data/company';
import {
  openingLine,
  optionsLine,
  outcomeRecord,
  relayReply,
  type VoiceContext,
  type VoiceOutcome,
} from '@/lib/voice/script';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/**
 * Twilio Conversation Relay websocket endpoint, hosted on Vercel Functions.
 *
 * Twilio connects to wss://HOST/api/voice/relay and exchanges JSON:
 *   in : setup / prompt / dtmf / interrupt / error
 *   out: { type: "text", token, last } and { type: "end", handoffData }
 *
 * Plain GET returns health JSON. POST accepts the same message shapes over
 * HTTP for testing. No credentials are read and nothing is dialed here.
 */

interface RelayMessage {
  type?: string;
  voicePrompt?: string;
  digit?: string;
  last?: boolean;
  utteranceUntilInterrupt?: string;
  customParameters?: Record<string, string>;
  [key: string]: unknown;
}

interface CallState {
  ctx: VoiceContext;
  turns: { speaker: string; text: string }[];
  interruptions: number;
  interrupted: boolean;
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
    callbackNumber: params.callback ?? process.env.TWILIO_NUMBER ?? 'the number on your invoice',
  };
}

function newState(params: Record<string, string> = {}): CallState {
  return { ctx: contextFrom(params), turns: [], interruptions: 0, interrupted: false };
}

function handleMessage(
  state: CallState,
  message: RelayMessage,
  speak: (token: string) => void,
  finish: (text: string, outcome: string) => void,
): void {
  switch (message.type) {
    case 'setup': {
      Object.assign(state, newState(message.customParameters ?? {}));
      // TwiML welcomeGreeting already spoke the opening; record, don't repeat.
      const opening = `${openingLine(state.ctx)} ${optionsLine(state.ctx)}`;
      state.turns.push({ speaker: 'agent', text: opening });
      break;
    }
    case 'prompt': {
      if (message.last === false) break;
      const heard = message.voicePrompt ?? '';
      state.turns.push({ speaker: 'customer', text: heard });
      const reply = relayReply(state.ctx, heard);
      const prefix = state.interrupted ? 'Got it. ' : '';
      state.interrupted = false;
      if (reply.outcome) finish(prefix + reply.text, reply.outcome);
      else speak(prefix + reply.text);
      break;
    }
    case 'dtmf': {
      const heard =
        message.digit === '1'
          ? 'text me the payment link'
          : message.digit === '3'
            ? 'something looks wrong'
            : message.digit === '0'
              ? 'stop calling me'
              : '';
      if (!heard) {
        speak('Press 1 for a payment link by email, 3 if something looks wrong, or 0 to stop automated calls.');
        break;
      }
      const reply = relayReply(state.ctx, heard);
      if (reply.outcome) finish(reply.text, reply.outcome);
      else speak(reply.text);
      break;
    }
    case 'interrupt':
      // Caller barged in. Stay quiet, remember it, acknowledge next reply.
      state.interruptions += 1;
      state.interrupted = true;
      break;
    case 'error':
      finish(
        `Sorry, something went wrong on my side. ${state.ctx.ownerFirstName} will follow up personally. Bye for now.`,
        'callback',
      );
      break;
    default:
      break;
  }
}

export async function GET(request: Request): Promise<Response> {
  const upgrade = request.headers.get('upgrade')?.toLowerCase();
  if (upgrade !== 'websocket') {
    return Response.json({
      service: 'BackOffice GTA Voice Chaser relay',
      websocket: 'wss://<host>/api/voice/relay',
      accepts: ['setup', 'prompt', 'dtmf', 'interrupt', 'error'],
      note: 'Twilio Conversation Relay connects here. Nothing is dialed by this endpoint.',
    });
  }

  return upgradeWebSocket((ws: WebSocket) => {
    const state = newState();
    const send = (msg: Record<string, unknown>) => {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
    };
    const speak = (token: string) => {
      state.turns.push({ speaker: 'agent', text: token });
      send({ type: 'text', token, last: true });
    };
    const finish = (text: string, outcome: string) => {
      speak(text);
      const record =
        outcome === 'callback'
          ? {
              audit: `Voice reminder call for invoice ${state.ctx.invoiceNumber} hit an error. Owner callback needed.`,
              followUp: `Voice call: error on invoice ${state.ctx.invoiceNumber}. Owner to call back personally.`,
            }
          : outcomeRecord(state.ctx, outcome as VoiceOutcome);
      send({
        type: 'end',
        handoffData: JSON.stringify({
          outcome,
          audit: record.audit,
          followUp: record.followUp,
          invoice: state.ctx.invoiceNumber,
          customer: state.ctx.customerName,
          turns: state.turns.length,
          interruptions: state.interruptions,
          transcript: state.turns,
        }),
      });
    };

    ws.on('message', (raw) => {
      let message: RelayMessage;
      try {
        message = JSON.parse(String(raw)) as RelayMessage;
      } catch {
        return;
      }
      handleMessage(state, message, speak, finish);
    });
  });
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
  const state = newState(message.customParameters ?? {});
  const out: Record<string, unknown>[] = [];
  handleMessage(
    state,
    message,
    (token) => out.push({ type: 'text', token, last: true }),
    (text, outcome) => out.push({ type: 'text', token: text, last: true, outcome, end: true }),
  );
  return Response.json(out[0] ?? { type: 'text', token: '', last: true });
}
