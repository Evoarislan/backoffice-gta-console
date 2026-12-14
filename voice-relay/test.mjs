/**
 * Local websocket smoke test. No Twilio, no network beyond localhost.
 * Starts the relay on an ephemeral port, plays a fake Conversation Relay
 * setup and prompt, and checks the spoken replies and the end handoff.
 */
import WebSocket from 'ws';
import { startServer } from './server.mjs';

const { httpServer, port } = await startServer(0);
const ws = new WebSocket(`ws://127.0.0.1:${port}/relay`);
const queue = [];
const waiters = [];
ws.on('message', (raw) => {
  const message = JSON.parse(String(raw));
  const waiter = waiters.shift();
  if (waiter) waiter(message);
  else queue.push(message);
});

function nextMessage() {
  if (queue.length) return Promise.resolve(queue.shift());
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timed out waiting for relay')), 5000);
    waiters.push((message) => {
      clearTimeout(timer);
      resolve(message);
    });
  });
}

function assert(condition, label) {
  if (!condition) throw new Error(`FAIL: ${label}`);
  console.log(`ok: ${label}`);
}

try {
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });

  ws.send(
    JSON.stringify({
      type: 'setup',
      callSid: 'CA-smoke-test',
      customParameters: {
        company: 'NorthPeak Heating and Air',
        owner: 'Dan',
        contact: 'Sam',
        customer: 'Sam Property Group',
        invoice: 'NP-1001',
        amount: '$6,850',
        dueStatus: "it's 97 days overdue",
        callback: '+14165550123',
      },
    }),
  );
  const opening = await nextMessage();
  assert(opening.type === 'text' && opening.last === true, 'setup speaks a text token');
  assert(opening.token.includes('NP-1001') && opening.token.includes('$6,850'), 'opening names invoice and amount');
  assert(opening.token.includes('97 days overdue'), 'opening states overdue status');
  assert(opening.token.includes('payment link has been sent'), 'opening states notice already sent');
  assert(opening.token.includes('AI assistant'), 'opening discloses AI assistant');

  ws.send(JSON.stringify({ type: 'interrupt', utteranceUntilInterrupt: 'Hi Sam' }));
  ws.send(JSON.stringify({ type: 'prompt', voicePrompt: 'Sure, text me the link', last: true }));
  const reply = await nextMessage();
  assert(reply.type === 'text' && reply.token.includes('link is already'), 'prompt gets pay-link reply');
  const end = await nextMessage();
  assert(end.type === 'end', 'outcome ends the call');
  const handoff = JSON.parse(end.handoffData);
  assert(handoff.outcome === 'pay-link-sent', 'handoff outcome is pay-link-sent');
  assert(handoff.audit.includes('NP-1001'), 'handoff audit names the invoice');

  console.log('SMOKE TEST PASS');
} finally {
  ws.close();
  httpServer.close();
}
