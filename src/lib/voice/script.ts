/**
 * Voice Chaser script and state machine, shared by the simulated call in
 * the console and the Twilio Conversation Relay stubs.
 *
 * Positioning: a reminder with a call to action. Owner-approved payment
 * reminders on behalf of the
 * business. The agent says it is an AI assistant in the first two
 * sentences, never takes card details, and never threatens anything.
 */

export type VoiceOutcome =
  | 'pay-link-sent'
  | 'promise-date'
  | 'dispute'
  | 'do-not-call'
  | 'wrong-number'
  | 'voicemail';

export interface VoiceContext {
  companyName: string;
  ownerFirstName: string;
  contactFirstName: string;
  customerName: string;
  invoiceNumber: string;
  amountLabel: string;
  issuedLabel: string;
  dueStatusLabel: string;
  callbackNumber: string;
}

export const OUTCOME_LABEL: Record<VoiceOutcome, string> = {
  'pay-link-sent': 'Pay link by text',
  'promise-date': 'Promise date noted',
  dispute: 'Dispute flagged to owner',
  'do-not-call': 'Do not call logged',
  'wrong-number': 'Wrong number logged',
  voicemail: 'Voicemail left',
};

export function openingLine(ctx: VoiceContext): string {
  return (
    `Hi ${ctx.contactFirstName}, ${ctx.companyName}'s AI assistant here. ` +
    `Friendly reminder: invoice ${ctx.invoiceNumber} for ${ctx.amountLabel} ` +
    `hasn't been paid yet, ${ctx.dueStatusLabel}. ` +
    `An overdue notice with a payment link has been sent to your email and texted to you.`
  );
}

export function optionsLine(ctx: VoiceContext): string {
  return (
    `You can pay from that link, tell me a date that works, ` +
    `or flag it to ${ctx.ownerFirstName} if something looks off.`
  );
}

export function outcomeLine(ctx: VoiceContext, outcome: VoiceOutcome, promiseDate?: string): string {
  switch (outcome) {
    case 'pay-link-sent':
      return (
        `Great, the link is already in your email and texts. Thanks ${ctx.contactFirstName}, bye.`
      );
    case 'promise-date':
      return (
        `Noted${promiseDate ? ` for ${promiseDate}` : ''}. I'll let ${ctx.ownerFirstName} know. Thanks, bye.`
      );
    case 'dispute':
      return (
        `Got it. I'll flag it to ${ctx.ownerFirstName} today. Thanks for telling me, bye.`
      );
    case 'do-not-call':
      return (
        `Of course, logged. Sorry to bother you, bye.`
      );
    case 'wrong-number':
      return (
        `Sorry about that, wrong number noted. Bye.`
      );
    case 'voicemail':
      return (
        `Hi, ${ctx.companyName}'s AI assistant. Please call ${ctx.ownerFirstName} back at ${ctx.callbackNumber} about a recent invoice. Thanks.`
      );
  }
}

/** What the owner sees in the audit log and the CRM follow-up note. */
export function outcomeRecord(
  ctx: VoiceContext,
  outcome: VoiceOutcome,
  promiseDate?: string,
): { audit: string; followUp: string } {
  const base = `invoice ${ctx.invoiceNumber} (${ctx.amountLabel})`;
  switch (outcome) {
    case 'pay-link-sent':
      return {
        audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer chose a payment link by text for ${base}.`,
        followUp: `Voice call: pay link text queued for ${base}. Check for payment in 2 days.`,
      };
    case 'promise-date':
      return {
        audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer promised payment${promiseDate ? ` by ${promiseDate}` : ''} for ${base}. Draft follow-up needs owner approval on that date.`,
        followUp: `Voice call: promised payment${promiseDate ? ` by ${promiseDate}` : ''} for ${base}. Owner approves any follow-up.`,
      };
    case 'dispute':
      return {
        audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer raised a dispute on ${base}. Flagged to owner, nothing further sent.`,
        followUp: `Voice call: dispute on ${base}. Owner reviews before any contact.`,
      };
    case 'do-not-call':
      return {
        audit: `Voice reminder call approved by ${ctx.ownerFirstName}, customer asked for no automated calls. Do-not-call logged for ${ctx.customerName}.`,
        followUp: `Voice call: do not call. No further automated contact for ${ctx.customerName}.`,
      };
    case 'wrong-number':
      return {
        audit: `Voice reminder call approved by ${ctx.ownerFirstName}, number answered by the wrong person. No invoice details shared. Wrong number logged for ${ctx.customerName}.`,
        followUp: `Voice call: wrong number for ${ctx.customerName}. Owner to confirm a better number.`,
      };
    case 'voicemail':
      return {
        audit: `Voice reminder call approved by ${ctx.ownerFirstName}, voicemail left for ${ctx.customerName} with company name and callback number only. No amount or invoice number recorded.`,
        followUp: `Voice call: voicemail left about ${base}. Wait for callback before any retry.`,
      };
  }
}

/**
 * Scripted reply for the Conversation Relay stub. Keyword based on purpose:
 * the live version swaps this for a model call behind the same guardrails.
 */
export function relayReply(ctx: VoiceContext, heard: string): { text: string; outcome: VoiceOutcome | null } {
  const said = heard.toLowerCase();
  if (/(stop|do not call|don't call|remove me|never call)/.test(said)) {
    return { text: outcomeLine(ctx, 'do-not-call'), outcome: 'do-not-call' };
  }
  if (/(wrong (number|person)|not (me|him|her)|who is this)/.test(said)) {
    return { text: outcomeLine(ctx, 'wrong-number'), outcome: 'wrong-number' };
  }
  if (/(dispute|wrong|incorrect|already paid|never (got|received)|charge)/.test(said)) {
    return { text: outcomeLine(ctx, 'dispute'), outcome: 'dispute' };
  }
  if (/(link|text me|pay now|send it)/.test(said)) {
    return { text: outcomeLine(ctx, 'pay-link-sent'), outcome: 'pay-link-sent' };
  }
  if (/(robot|ai|machine|real person|human)/.test(said)) {
    return {
      text:
`Yep, AI assistant for ${ctx.companyName}. Want ${ctx.ownerFirstName} to call you instead?`,
      outcome: null,
    };
  }
  if (/(yes|okay|ok|sure|go ahead|speaking|this is)/.test(said)) {
    return { text: optionsLine(ctx), outcome: null };
  }
  if (/(next week|friday|monday|tuesday|wednesday|thursday|payday|date|later)/.test(said)) {
    return { text: outcomeLine(ctx, 'promise-date'), outcome: 'promise-date' };
  }
  return {
    text:
`Sorry, say link, a date, or flag it. Which one?`,
    outcome: null,
  };
}
