/**
 * Outbound Voice Chaser helper. Correct order, always:
 *   1. overdue notice email (stub unless Resend env is set)
 *   2. overdue notice text with the payment link (Twilio SMS)
 *   3. the reminder call (Twilio voice + Conversation Relay)
 * The call script says the notice "has been sent", so the notice goes
 * first and the call only fires after it. If a notice step fails live,
 * the call does not fire.
 *
 * Dry-run is the default: prints exactly what would happen, makes no
 * network calls, needs no credentials.
 *
 * Live mode needs the explicit --live flag plus env:
 *   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_NUMBER (the number
 *   bought with promo credits), TWILIO_RELAY_WSS_URL (wss://HOST/relay)
 * Optional email: RESEND_API_KEY, EMAIL_FROM
 *
 * Usage:
 *   node call.mjs --to +14165550123 --contact Sam --invoice NP-1001 \
 *     --amount '$6,850' --due-status "it's 97 days overdue" \
 *     --email sam@example.com --pay-link https://example.com/pay/NP-1001
 *   node call.mjs ... --live   (only with promo credits and owner approval)
 */
import { contextFrom, openingLine } from './script.mjs';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--live') args.live = true;
    else if (token.startsWith('--')) {
      args[token.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildTwiml(ctx, relayUrl) {
  const params = [
    ['company', ctx.companyName],
    ['owner', ctx.ownerFirstName],
    ['contact', ctx.contactFirstName],
    ['customer', ctx.customerName],
    ['invoice', ctx.invoiceNumber],
    ['amount', ctx.amountLabel],
    ['issued', ctx.issuedLabel],
    ['dueStatus', ctx.dueStatusLabel],
    ['callback', ctx.callbackNumber],
  ]
    .map(([name, value]) => `      <Parameter name="${name}" value="${escapeXml(value)}" />`)
    .join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    '  <Connect>',
    `    <ConversationRelay url="${escapeXml(relayUrl)}" dtmfDetection="true" interruptible="speech">`,
    params,
    '    </ConversationRelay>',
    '  </Connect>',
    '</Response>',
  ].join('\n');
}

export function noticeText(ctx, payLink) {
  return (
    `${ctx.companyName}: friendly reminder, invoice ${ctx.invoiceNumber} ` +
    `for ${ctx.amountLabel} hasn't been paid yet, ${ctx.dueStatusLabel}. ` +
    `Pay here: ${payLink} Questions? Reply or call ${ctx.callbackNumber}.`
  );
}

async function twilioPost(path, form) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(form),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Twilio ${path} failed (${response.status}): ${body.message ?? 'unknown'}`);
  }
  return body;
}

async function sendEmailNotice(ctx, args, text) {
  if (!args.email) {
    console.log('1. Email notice: skipped, no --email given.');
    return;
  }
  if (!args.live || !process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.log(`1. Email notice ${args.live ? '(stub, no Resend env)' : '(dry-run)'} to ${args.email}:`);
    console.log(`   Subject: Reminder: invoice ${ctx.invoiceNumber} for ${ctx.amountLabel}`);
    console.log(`   ${text}`);
    return;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [args.email],
      subject: `Reminder: invoice ${ctx.invoiceNumber} for ${ctx.amountLabel}`,
      text,
    }),
  });
  if (!response.ok) throw new Error(`Resend failed (${response.status})`);
  console.log(`1. Email notice sent to ${args.email}.`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const payLink = args['pay-link'] ?? 'https://example.com/pay/DEMO';
  const ctx = contextFrom({
    company: args.company,
    owner: args.owner,
    contact: args.contact,
    customer: args.customer,
    invoice: args.invoice,
    amount: args.amount,
    issued: args.issued,
    dueStatus: args['due-status'],
    callback: process.env.TWILIO_NUMBER ?? args.callback,
  });
  const relayUrl = process.env.TWILIO_RELAY_WSS_URL ?? 'wss://YOUR-RELAY-HOST/relay';
  const text = noticeText(ctx, payLink);
  const twiml = buildTwiml(ctx, relayUrl);

  if (args.live) {
    const missing = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_NUMBER', 'TWILIO_RELAY_WSS_URL'].filter(
      (name) => !process.env[name],
    );
    if (missing.length || !args.to) {
      throw new Error(`Live mode needs ${missing.join(', ') || '--to'} set. Nothing was sent or dialed.`);
    }
  }
  console.log(args.live ? 'LIVE MODE' : 'DRY-RUN (no network calls, nothing sent or dialed)');
  console.log('');

  // Step 1: email notice.
  await sendEmailNotice(ctx, args, text);

  // Step 2: text notice with the payment link.
  if (!args.live) {
    console.log(`2. SMS notice (dry-run) to ${args.to ?? '<--to number>'}:`);
    console.log(`   ${text}`);
  } else {
    const sms = await twilioPost('/Messages.json', {
      To: args.to,
      From: process.env.TWILIO_NUMBER,
      Body: text,
    });
    console.log(`2. SMS notice sent, sid ${sms.sid}.`);
  }

  // Step 3: the call, only after the notice is out.
  if (!args.live) {
    console.log(`3. Call (dry-run) to ${args.to ?? '<--to number>'} from ${process.env.TWILIO_NUMBER ?? '<TWILIO_NUMBER>'}.`);
    console.log(`   Agent opens: "${openingLine(ctx)}"`);
    console.log('   TwiML:');
    console.log(twiml.split('\n').map((line) => `   ${line}`).join('\n'));
    console.log('');
    console.log('Dry-run complete. Add --live with Twilio env set to send for real.');
    return;
  }

  const call = await twilioPost('/Calls.json', {
    To: args.to,
    From: process.env.TWILIO_NUMBER,
    Twiml: twiml,
  });
  console.log(`3. Call placed, sid ${call.sid}, status ${call.status}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
