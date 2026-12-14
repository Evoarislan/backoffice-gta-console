/**
 * Voice Chaser script and state machine, shared by the simulated call in
 * the console and the Twilio Conversation Relay stubs.
 *
 * Positioning is locked: owner-approved payment reminders on behalf of the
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
    `Hi, is this ${ctx.contactFirstName}? I'm an AI assistant calling on behalf of ` +
    `${ctx.companyName}. ${ctx.ownerFirstName} asked me to check in about invoice ` +
    `${ctx.invoiceNumber} for ${ctx.amountLabel}, from ${ctx.issuedLabel}. ` +
    `Is now an okay time for a quick one-minute check-in?`
  );
}

export function optionsLine(ctx: VoiceContext): string {
  return (
    `Thanks. Three easy options. One, I can text you a secure payment link right after ` +
    `this call, and you pay ${ctx.companyName} directly. I never take card details. ` +
    `Two, tell me a date that works and I'll note it for ${ctx.ownerFirstName}. ` +
    `Three, if something looks wrong, say so and I'll flag it straight to ` +
    `${ctx.ownerFirstName} today. Nothing further happens until they review it. ` +
    `Which works best?`
  );
}

export function outcomeLine(ctx: VoiceContext, outcome: VoiceOutcome, promiseDate?: string): string {
  switch (outcome) {
    case 'pay-link-sent':
      return (
        `Perfect. The payment link text goes out right after this call. ` +
        `Thanks, ${ctx.contactFirstName}. You'll get a short summary text, and ` +
        `${ctx.ownerFirstName} sees exactly what we agreed. Bye for now.`
      );
    case 'promise-date':
      return (
        `Noted${promiseDate ? ` for ${promiseDate}` : ''}. I'll pass that to ` +
        `${ctx.ownerFirstName}, who approves everything before anything else goes out. ` +
        `Thanks, ${ctx.contactFirstName}. Bye for now.`
      );
    case 'dispute':
      return (
        `Understood, thank you for telling me. I've flagged it straight to ` +
        `${ctx.ownerFirstName} today, and nothing further happens until they review it. ` +
        `Bye for now.`
      );
    case 'do-not-call':
      return (
        `Of course. I've logged that, and you will not get automated calls from ` +
        `${ctx.companyName} again. Sorry for the interruption. Bye for now.`
      );
    case 'wrong-number':
      return (
        `Sorry about that. I have not shared any details, and I'll note this number ` +
        `as wrong for ${ctx.ownerFirstName}. Bye for now.`
      );
    case 'voicemail':
      return (
        `Hi, this is an AI assistant calling on behalf of ${ctx.companyName}. ` +
        `${ctx.ownerFirstName} asked me to check in about a recent invoice. ` +
        `Please call back at ${ctx.callbackNumber}. Thanks, bye for now.`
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
        `Yes, plainly: I'm an AI assistant calling on behalf of ${ctx.companyName}, ` +
        `and ${ctx.ownerFirstName} approved this call. I can also ask ` +
        `${ctx.ownerFirstName} to call you back personally. Which would you prefer?`,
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
      `Sorry, I want to make sure I get this right. You can say: text me the payment ` +
      `link, give me a date that works, or flag something that looks wrong for ` +
      `${ctx.ownerFirstName} to review.`,
    outcome: null,
  };
}
