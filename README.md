# BackOffice GTA

Invoice chasing and invoicing admin for GTA trades companies. Agents chase overdue invoices up a ladder, the owner approves every send, and no money is ever touched by the system.

Live demo: https://backoffice-gta-console.vercel.app

## Voice Chaser (Twilio Voice AI Hackathon)

A reminder with a call to action for overdue invoices. The owner approves the call in the queue, the overdue notice with a payment link goes out by email and text first, then Twilio Conversation Relay places the call. The agent discloses it is an AI assistant, names the invoice and amount, and offers three outcomes: pay from the link, promise a date, or flag it to the owner. No money is taken on the call. Outcomes write back to the audit log and CRM.

- Simulated call with spoken script: https://backoffice-gta-console.vercel.app/voice
- Relay server, script, and outbound helper: voice-relay/
- Licence: MIT
