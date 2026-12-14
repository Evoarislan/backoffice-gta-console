/**
 * BackOffice GTA Voice Chaser: Twilio Conversation Relay websocket server.
 *
 * Standalone, no Next.js. Deploy anywhere that holds a websocket open
 * (Render, Fly.io, Railway, a small VPS). Twilio connects to wss://HOST/relay
 * once a number or outbound call points Conversation Relay at it.
 *
 * Protocol (Twilio Conversation Relay):
 *   in : { type: "setup", customParameters: {...invoice context...} }
 *        { type: "prompt", voicePrompt: "what the caller said", last: true }
 *        { type: "dtmf", digit: "1" }
 *        { type: "interrupt", utteranceUntilInterrupt: "..." }
 *        { type: "error", description: "..." }
 *   out: { type: "text", token: "words to speak", last: true }
 *        { type: "end", handoffData: "<json outcome for the owner log>" }
 *
 * No credentials are read here and nothing is dialed. The call helper
 * (call.mjs) is the only piece that talks to Twilio's REST API, and only
 * with an explicit --live flag.
 */
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import {
  contextFrom,
  createCallState,
  openingLine,
  optionsLine,
  outcomeRecord,
} from './script.mjs';
import { smartReply } from './llm.mjs';

const PORT = Number(process.env.PORT ?? 8080);

function send(ws, message) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
}

function speak(ws, token) {
  send(ws, { type: 'text', token, last: true });
}

function finish(ws, state, reply) {
  speak(ws, reply.text);
  const ctx = state.ctx;
  const record = outcomeRecord(ctx, reply.outcome, reply.promiseDate, reply.detail);
  send(ws, {
    type: 'end',
    handoffData: JSON.stringify({
      outcome: reply.outcome,
      promiseDate: reply.promiseDate ?? null,
      audit: record.audit,
      followUp: record.followUp,
      invoice: ctx.invoiceNumber,
      customer: ctx.customerName,
      turns: state.turns.length,
      interruptions: state.interruptions,
      source: reply.source ?? 'scripted',
      transcript: state.turns,
    }),
  });
}

export async function handleMessage(ws, state, raw) {
  let message;
  try {
    message = JSON.parse(String(raw));
  } catch {
    console.warn('[relay] non-JSON message ignored');
    return;
  }

  switch (message.type) {
    case 'setup': {
      Object.assign(state, createCallState(contextFrom(message.customParameters ?? {})));
      state.callSid = message.callSid ?? null;
      console.log(
        `[relay] setup call=${state.callSid ?? 'unknown'} invoice=${state.ctx.invoiceNumber}`,
      );
      // No welcomeGreeting in the TwiML on purpose: the server speaks the
      // opening and the call to action itself, in one turn.
      const opening = `${openingLine(state.ctx)} ${optionsLine(state.ctx)}`;
      state.turns.push({ speaker: 'agent', text: opening });
      speak(ws, opening);
      break;
    }
    case 'prompt': {
      if (message.last === false) break; // partial transcript, wait
      const heard = message.voicePrompt ?? '';
      console.log(`[relay] prompt: ${JSON.stringify(heard)}`);
      const reply = await smartReply(state.ctx, heard, state);
      if (reply.outcome) finish(ws, state, reply);
      else speak(ws, reply.text);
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
        speak(
          ws,
          'Press 1 to pay from the link, 3 if something looks wrong, or 0 to stop automated calls.',
        );
        break;
      }
      const reply = await smartReply(state.ctx, heard, state);
      if (reply.outcome) finish(ws, state, reply);
      else speak(ws, reply.text);
      break;
    }
    case 'interrupt':
      // Caller barged in. Stay quiet, remember it, let their prompt arrive.
      // Next reply acknowledges instead of restarting the script.
      state.interruptions += 1;
      state.interrupted = true;
      state.lastHeardBeforeInterrupt = message.utteranceUntilInterrupt ?? '';
      console.log(
        `[relay] interrupt #${state.interruptions} after: ${JSON.stringify(state.lastHeardBeforeInterrupt)}`,
      );
      break;
    case 'error':
      console.error(`[relay] error: ${message.description ?? 'unknown'}`);
      finish(ws, state, {
        text: `Sorry, something went wrong on my side. ${state.ctx.ownerFirstName} will follow up personally. Bye for now.`,
        outcome: 'callback',
      });
      break;
    default:
      console.warn(`[relay] unknown message type: ${String(message.type)}`);
  }
}

export function startServer(port = PORT) {
  const httpServer = createServer((req, res) => {
    if (req.url === '/health' || req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          service: 'BackOffice GTA Voice Chaser relay',
          websocket: '/relay',
          note: 'Twilio Conversation Relay connects here. Nothing is dialed by this server.',
        }),
      );
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const wss = new WebSocketServer({ server: httpServer, path: '/relay' });
  wss.on('connection', (ws) => {
    const state = { ...createCallState(contextFrom({})), callSid: null };
    let queue = Promise.resolve();
    ws.on('message', (raw) => { queue = queue.then(() => handleMessage(ws, state, raw)).catch((e) => console.error('[relay]', e.message)); });
    ws.on('close', () =>
      console.log(`[relay] closed call=${state.callSid ?? 'unknown'}`),
    );
    ws.on('error', (err) => console.error(`[relay] socket error: ${err.message}`));
  });

  return new Promise((resolve) => {
    httpServer.listen(port, () => {
      console.log(`[relay] listening on :${port}, websocket path /relay`);
      resolve({ httpServer, wss, port: httpServer.address().port });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
