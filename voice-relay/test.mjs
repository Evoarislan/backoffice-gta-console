/**
 * Local websocket tests. No Twilio, no LLM keys, localhost only.
 * Scenarios: interruption + pay link, already paid, messy dispute,
 * promise date, how-much context memory, talk-to-accountant callback.
 */
delete process.env.GROQ_API_KEY;
delete process.env.OPENAI_API_KEY;
import WebSocket from 'ws';
import { startServer } from './server.mjs';
import { extractPromiseDate } from './script.mjs';

const { httpServer, port } = await startServer(0);
function assert(c, label) { if (!c) throw new Error(`FAIL: ${label}`); console.log(`ok: ${label}`); }

async function scenario(name, steps) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/relay`);
  const queue = [], waiters = [];
  ws.on('message', (raw) => { const m = JSON.parse(String(raw)); const w = waiters.shift(); if (w) w(m); else queue.push(m); });
  const next = () => queue.length ? Promise.resolve(queue.shift()) : new Promise((res, rej) => { const t=setTimeout(()=>rej(new Error(`${name} timeout`)),5000); waiters.push(m=>{clearTimeout(t);res(m);}); });
  await new Promise((res, rej) => { ws.once('open', res); ws.once('error', rej); });
  ws.send(JSON.stringify({ type:'setup', callSid:`CA-${name}`, customParameters:{ company:'NorthPeak Heating and Air', owner:'Dan', contact:'Sam', customer:'Sam Property Group', invoice:'NP-1001', amount:'$6,850', dueStatus:"it's 97 days overdue", callback:'+14165550123' } }));
  const opening = await next();
  assert(opening.token.includes('NP-1001') && opening.token.includes('AI assistant'), `${name}: opening context + disclosure`);
  let last;
  for (const step of steps) {
    ws.send(JSON.stringify(step.send));
    if (step.expect) { last = await next(); assert(step.expect(last), `${name}: ${step.label}`); }
    if (step.end) { const end = await next(); assert(end.type==='end', `${name}: ends`); last = JSON.parse(end.handoffData); assert(step.end(last), `${name}: handoff`); }
  }
  ws.close();
  return last;
}

try {
  assert(extractPromiseDate('paid last Tuesday') === null, 'past Tuesday is not a promise');
  assert(extractPromiseDate('pay you next Friday') === 'next friday', 'extract next Friday');

  await scenario('interrupt', [
    { send:{type:'interrupt', utteranceUntilInterrupt:'Hi Sam, NorthPeak'}, label:'interrupt silent' },
    { send:{type:'prompt', voicePrompt:'yeah yeah, just text me the link', last:true}, label:'ack + pay link', expect:m=>m.token.startsWith('Got it.') && m.token.includes('link is already'), end:h=>h.outcome==='pay-link-sent' && h.interruptions===1 && h.turns>=3 },
  ]);
  await scenario('already-paid', [
    { send:{type:'prompt', voicePrompt:'uh, we already paid that last Tuesday, cheque is in the mail', last:true}, label:'already paid acknowledged', expect:m=>m.token.includes('already be paid') && m.token.includes('flag it to Dan'), end:h=>h.outcome==='dispute' },
  ]);
  await scenario('messy-dispute', [
    { send:{type:'prompt', voicePrompt:'wait what invoice is this even for', last:true}, label:'what invoice answered with context', expect:m=>m.token.includes('NP-1001') && m.token.includes('$6,850') },
    { send:{type:'prompt', voicePrompt:'no that amount is wrong, we never got that charge', last:true}, label:'messy dispute closes', expect:m=>m.token.includes('flag it to Dan'), end:h=>h.outcome==='dispute' && h.turns>=5 },
  ]);
  await scenario('promise', [
    { send:{type:'prompt', voicePrompt:'how much was it again?', last:true}, label:'how much answered', expect:m=>m.token.includes('$6,850') },
    { send:{type:'prompt', voicePrompt:'ok I can pay next Friday', last:true}, label:'promise date extracted', expect:m=>m.token.includes('next friday'), end:h=>h.outcome==='promise-date' && h.promiseDate==='next friday' },
  ]);
  await scenario('accountant', [
    { send:{type:'prompt', voicePrompt:'you need to talk to my accountant, she handles invoices', last:true}, label:'accountant callback', expect:m=>m.token.includes('accountant handles'), end:h=>h.outcome==='callback' },
  ]);
  await scenario('who', [
    { send:{type:'prompt', voicePrompt:'who is this?', last:true}, label:'identity answered, call continues', expect:m=>m.token.includes('AI assistant') && m.token.includes('NP-1001') },
    { send:{type:'prompt', voicePrompt:'call me back later, I am driving', last:true}, label:'callback later closes', expect:m=>m.token.includes('Dan'), end:h=>h.outcome==='callback' },
  ]);
  console.log('SMOKE TEST PASS');
} finally { httpServer.close(); }
