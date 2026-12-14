# Voice Chaser relay server

Real Twilio Conversation Relay backend for BackOffice GTA, built and
tested at $0 before the promo credit lands. Nothing here dials or sends
until the call helper runs with an explicit `--live` flag and Twilio
credentials in the environment.

## Pieces

- `server.mjs`: standalone websocket server. Twilio Conversation Relay
  connects to `wss://HOST/relay`. Handles `setup` (reads the invoice
  context from `customParameters`), `prompt`, `dtmf` (1 pay link,
  3 dispute, 0 stop), `interrupt` (stays quiet, caller barged in), and
  `error`. Replies with `{ type: "text", token, last: true }` and ends
  with `{ type: "end", handoffData }` carrying the outcome, audit line,
  and CRM follow-up for the owner.
- `script.mjs`: the call script, plain-JS mirror of
  `src/lib/voice/script.ts`. Keep the two in sync. A reminder with a
  call to action: honest AI disclosure, unpaid amount and overdue
  status stated, notice already sent, then pay from the link, promise
  a date, or flag a dispute. No card details, no threats, never
  collections wording.
- `call.mjs`: outbound helper, correct order enforced: overdue notice
  email first, notice text with payment link second, call last. The
  script says the notice "has been sent", so it goes first, and a
  failed notice step stops the call.
- `test.mjs`: local websocket smoke test, fake setup and prompt,
  localhost only.

## Test now, $0

```sh
cd voice-relay
npm install   # one dependency: ws
npm test      # smoke test, prints SMOKE TEST PASS
npm run dry-run   # prints email, SMS, call order and TwiML, sends nothing
```

Dry-run is the default for `call.mjs`. It needs no credentials and
makes no network calls.

## Go live when promo credit lands

1. Redeem the promo code (upgrades the trial, unlocks Conversation
   Relay) and buy one Canadian number with the credits.
2. Deploy this folder anywhere that holds a websocket open (Render,
   Fly.io, Railway, small VPS). Start command `npm start`, port from
   `PORT`. Health check at `/health`, websocket at `/relay`.
3. Set env where `call.mjs` runs (never commit these):
   `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_NUMBER`,
   `TWILIO_RELAY_WSS_URL=wss://YOUR-HOST/relay`.
   Optional email: `RESEND_API_KEY`, `EMAIL_FROM`. Without them the
   email step prints as a stub and the text still goes first.
4. Owner approves a call in the console, then:
   `node call.mjs --to +1... --contact Sam --invoice NP-1001 --amount '$6,850' --due-status "it's 97 days overdue" --email sam@example.com --pay-link https://... --live`
5. Judges can also call the Twilio number directly: point the number's
   voice webhook at the console `/api/voice/twiml` with
   `TWILIO_RELAY_WSS_URL` set, or serve the same TwiML from the relay
   host.

Cost check at published rates: number $1.15/month, Relay $0.07/minute
plus voice $0.014/minute outbound, SMS about 2 cents. A one-minute
call is roughly $0.09, so the $25 promo covers the number plus
hundreds of test and demo calls.
