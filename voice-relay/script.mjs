/**
 * Voice Chaser script + messy-speech classifier.
 * Reminder with a call to action. Honest AI disclosure, no card details,
 * no threats, never collections wording. Human brevity: short turns,
 * remember context, close with an action.
 */
export const OUTCOMES = ['pay-link-sent','promise-date','dispute','do-not-call','wrong-number','callback','voicemail'];

export function contextFrom(params = {}) {
  return {
    companyName: params.company ?? 'NorthPeak Heating and Air',
    ownerFirstName: params.owner ?? 'Dan',
    contactFirstName: params.contact ?? 'there',
    customerName: params.customer ?? 'your company',
    invoiceNumber: params.invoice ?? 'on file',
    amountLabel: params.amount ?? 'the amount on the invoice',
    issuedLabel: params.issued ?? 'recently',
    dueStatusLabel: params.dueStatus ?? "it's overdue",
    callbackNumber: params.callback ?? 'the number on your invoice',
  };
}
export function openingLine(ctx) {
  return `Hi ${ctx.contactFirstName}, ${ctx.companyName}'s AI assistant here. Friendly reminder: invoice ${ctx.invoiceNumber} for ${ctx.amountLabel} hasn't been paid yet, ${ctx.dueStatusLabel}. An overdue notice with a payment link has been sent to your email and texted to you.`;
}
export function optionsLine(ctx) {
  return `You can pay from that link, tell me a date that works, or flag it to ${ctx.ownerFirstName} if something looks off.`;
}
export function outcomeLine(ctx, outcome, promiseDate, detail) {
  switch (outcome) {
    case 'pay-link-sent': return `Great, the link is already in your email and texts. Thanks ${ctx.contactFirstName}, bye.`;
    case 'promise-date': return `Noted${promiseDate ? ` for ${promiseDate}` : ''}. I'll let ${ctx.ownerFirstName} know. Thanks, bye.`;
    case 'dispute': return detail ? `${detail} I'll flag it to ${ctx.ownerFirstName} today to check. Thanks for telling me, bye.` : `Got it. I'll flag it to ${ctx.ownerFirstName} today. Thanks for telling me, bye.`;
    case 'do-not-call': return 'Of course, logged. Sorry to bother you, bye.';
    case 'wrong-number': return 'Sorry about that, wrong number noted. Bye.';
    case 'callback': return detail ? `${detail} I'll let ${ctx.ownerFirstName} know. Thanks, bye.` : `No problem. I'll ask ${ctx.ownerFirstName} to follow up. Thanks, bye.`;
    case 'voicemail': return `Hi, ${ctx.companyName}'s AI assistant. Please call ${ctx.ownerFirstName} back at ${ctx.callbackNumber} about a recent invoice. Thanks.`;
    default: return 'Thanks, bye.';
  }
}
export function outcomeRecord(ctx, outcome, promiseDate, detail) {
  const base = `invoice ${ctx.invoiceNumber} (${ctx.amountLabel})`;
  const note = detail ? ` Caller said: ${detail}` : '';
  switch (outcome) {
    case 'pay-link-sent': return { audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer chose a payment link by text for ${base}.${note}`, followUp: `Voice call: pay link text queued for ${base}. Check for payment in 2 days.` };
    case 'promise-date': return { audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer promised payment${promiseDate ? ` by ${promiseDate}` : ''} for ${base}.${note} Draft follow-up needs owner approval on that date.`, followUp: `Voice call: promised payment${promiseDate ? ` by ${promiseDate}` : ''} for ${base}. Owner approves any follow-up.` };
    case 'dispute': return { audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer raised a dispute on ${base}.${note} Flagged to owner, nothing further sent.`, followUp: `Voice call: dispute on ${base}. Owner reviews before any contact.` };
    case 'do-not-call': return { audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer asked for no automated calls. Do-not-call logged for ${ctx.customerName}.`, followUp: `Voice call: do not call. No further automated contact for ${ctx.customerName}.` };
    case 'wrong-number': return { audit: `Voice reminder call approved by ${ctx.ownerFirstName}, number answered by the wrong person. No invoice details shared. Wrong number logged for ${ctx.customerName}.`, followUp: `Voice call: wrong number for ${ctx.customerName}. Owner to confirm a better number.` };
    case 'callback': return { audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer asked for a callback on ${base}.${note}`, followUp: `Voice call: callback requested on ${base}. Owner follows up personally.` };
    case 'voicemail': return { audit: `Voice reminder call approved by ${ctx.ownerFirstName}, voicemail left for ${ctx.customerName} with company name and callback number only. No amount or invoice number recorded.`, followUp: `Voice call: voicemail left about ${base}. Wait for callback before any retry.` };
    default: return { audit: `Voice reminder call ended for ${base}.`, followUp: 'Voice call: owner review.' };
  }
}

const WEEKDAYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
export function extractPromiseDate(heard, now = new Date()) {
  const s = String(heard ?? '').toLowerCase();
  const iso = s.match(/\b(20\d{2}-\d{2}-\d{2})\b/); if (iso) return iso[1];
  const md = s.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/);
  if (md) return `${md[1]} ${md[2]}`;
  const inDays = s.match(/\bin\s+(\d+|a|one|two|three|four|five|six|seven)\s+days?\b/);
  if (inDays) {
    const words = {a:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7};
    const n = words[inDays[1]] ?? Number(inDays[1]);
    const d = new Date(now); d.setDate(d.getDate()+n);
    return d.toISOString().slice(0,10);
  }
  if (/\btomorrow\b/.test(s)) { const d=new Date(now); d.setDate(d.getDate()+1); return `tomorrow (${d.toISOString().slice(0,10)})`; }
  if (/\bnext week\b/.test(s)) return 'next week';
  if (/\bend of (the )?(month|week)\b/.test(s)) return s.match(/end of (?:the )?(month|week)/)[0];
  if (/\bpayday\b/.test(s)) return 'payday';
  for (const day of WEEKDAYS) {
    if (new RegExp(`\\b(next\\s+)?${day}\\b`).test(s)) {
      // A past reference ("paid last Tuesday") is not a promise.
      if (new RegExp(`\\b(last|paid|sent|mailed)\\b[^.]*\\b${day}\\b`).test(s)) return null;
      return s.includes(`next ${day}`) ? `next ${day}` : day;
    }
  }
  return null;
}

export function createCallState(ctx) {
  return { ctx, turns: [], interruptions: 0, interrupted: false, outcome: null, promiseDate: null, asked: {}, emptyTurns: 0, startedAt: new Date().toISOString() };
}

/** Scripted classifier. state is optional; when present it is updated. */
export function relayReply(ctx, heard, state) {
  const raw = String(heard ?? '').trim();
  const s = raw.toLowerCase();
  const ack = state?.interrupted ? 'Got it. ' : '';
  if (state) { state.turns.push({ speaker:'caller', text: raw }); state.interrupted = false; }
  const done = (outcome, detail, promiseDate=null) => {
    if (state) { state.outcome = outcome; state.promiseDate = promiseDate; }
    const text = ack + outcomeLine(ctx, outcome, promiseDate, detail);
    if (state) state.turns.push({ speaker:'agent', text });
    return { text, outcome, promiseDate, detail: detail ?? null, source:'scripted' };
  };
  const stay = (text, key) => {
    if (state && key) state.asked[key] = (state.asked[key] ?? 0) + 1;
    const t = ack + text;
    if (state) state.turns.push({ speaker:'agent', text:t });
    return { text:t, outcome:null, promiseDate:null, detail:null, source:'scripted' };
  };

  if (!s) {
    if (state) state.emptyTurns += 1;
    if ((state?.emptyTurns ?? 1) >= 2) return done('callback', 'No clear answer on the call.');
    return stay(`Still there, ${ctx.contactFirstName}? Link, a date, or flag it to ${ctx.ownerFirstName}.`, 'silence');
  }
  if (/(stop calling|do not call|don't call|remove me|never call|take me off)/.test(s)) return done('do-not-call');
  if (/(wrong number|wrong person|not (me|him|her|them)|no one here by that name|doesn't work here|does not work here)/.test(s)) return done('wrong-number');
  // Already paid / cheque: acknowledge specifically, owner checks records.
  if (/(already paid|paid (it|that|this|last|on|in full)|payment (was )?sent|sent (a |the )?(cheque|check|e-?transfer|payment)|cheque('s| is)? in the mail|check('s| is)? in the mail|mailed (a |the )?(cheque|check))/.test(s)) {
    return done('dispute', 'Thanks, sounds like it may already be paid.', null);
  }
  if (/(talk to|ask|speak to|check with) (my |the )?(wife|husband|spouse|partner|accountant|bookkeeper|office|boss|manager)/.test(s) || /(wife|husband|accountant|bookkeeper) (handles|pays|does) (that|this|the bills|invoices)/.test(s)) {
    const who = s.match(/(wife|husband|spouse|partner|accountant|bookkeeper|office|boss|manager)/)?.[1] ?? 'them';
    return done('callback', `Understood, ${who} handles that.`);
  }
  if (/(call (me )?back|callback|busy|driving|in a meeting|bad time|not a good time|later)/.test(s) && !extractPromiseDate(s)) {
    return done('callback', 'No problem, bad time.');
  }
  if (/(dispute|wrong amount|incorrect|never (got|received)|didn't (get|receive)|not our|we didn't|charge is wrong|overcharged|double)/.test(s)) {
    return done('dispute', 'Understood, something looks off.');
  }
  if (/(how much|what('s| is) the (amount|balance|total)|amount owing|balance)/.test(s)) {
    const again = (state?.asked.amount ?? 0) > 0;
    return stay(again ? `${ctx.amountLabel}, invoice ${ctx.invoiceNumber}. Link, a date, or flag it?` : `It's ${ctx.amountLabel} on invoice ${ctx.invoiceNumber}, ${ctx.dueStatusLabel}. ${optionsLine(ctx)}`, 'amount');
  }
  if (/(what invoice|which invoice|what('s| is) this for|what for|remind me what)/.test(s)) {
    return stay(`Invoice ${ctx.invoiceNumber} from ${ctx.companyName}, ${ctx.amountLabel}, ${ctx.dueStatusLabel}. ${optionsLine(ctx)}`, 'invoice');
  }
  if (/(who is this|who('s| is) calling|who are you)/.test(s)) {
    return stay(`${ctx.companyName}'s AI assistant, ${ctx.ownerFirstName} approved this reminder about invoice ${ctx.invoiceNumber}. ${optionsLine(ctx)}`, 'identity');
  }
  if (/(robot|are you (a )?(ai|machine|human|real)|real person|talk to a (person|human)|human please)/.test(s)) {
    if (/(talk to|want|get me) a (person|human)/.test(s)) return done('callback', 'Of course.');
    return stay(`Yep, AI assistant for ${ctx.companyName}. Want ${ctx.ownerFirstName} to call you instead, or use the link?`, 'identity');
  }
  if (/(angry|furious|ridiculous|harass|leave me alone|annoying)/.test(s)) {
    return done('callback', 'Sorry about that.');
  }
  const promise = extractPromiseDate(s);
  if (promise && /(pay|paid|send|settle|take care|handle|by|on|next|tomorrow|friday|monday|tuesday|wednesday|thursday|saturday|sunday|payday|later|week|month)/.test(s)) {
    return done('promise-date', null, promise);
  }
  if (/(link|text me|pay now|send it|pay from|i'll pay|will pay|paying|use the link|okay.*pay|sure.*pay)/.test(s)) return done('pay-link-sent');
  if (/(yes|yeah|yep|okay|ok|sure|go ahead|speaking|this is|that's me)/.test(s)) {
    return stay(optionsLine(ctx), 'options');
  }
  if (/(no|nope|can't|cannot|not now|don't know|unsure|maybe)/.test(s)) {
    return stay(`No pressure. Link in your texts, a date, or I flag it to ${ctx.ownerFirstName}. Which is easiest?`, 'options');
  }
  // Graceful recovery, once with context, then close with callback.
  if ((state?.asked.recovery ?? 0) >= 1) return done('callback', 'Let me have a person follow up.');
  return stay(`Sorry, I want to get this right. For invoice ${ctx.invoiceNumber}: pay from the link, give me a date, or flag it?`, 'recovery');
}
