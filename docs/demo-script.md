# Demo script (about 3 minutes) — drafted Dec 4, 2026

Product: BackOffice GTA console, seeded demo company NorthPeak Heating and Air (Mississauga, HVAC). One screen throughout; no slideware. The agent run is LIVE, not pre-seeded.

**0:00–0:25 — The problem, on the money board.**
"This is NorthPeak Heating and Air, a 14-person HVAC company in Mississauga. $38,450 is sitting overdue across 14 invoices. The oldest is 97 days. The owner, Dan, does great work and hates chasing money, so mostly nobody chases it."
(Show: money board totals, aging buckets 7 / 3 / 2 / 2.)

**0:25–1:20 — Run the agents, live.**
Click "Run nightly agents". "Every night the agents provision their own sandbox on Sandcovery, no human signup, the owner just claims it later. Inside the sandbox the Chaser works the ladder: friendly at day 7, firm at day 21, escalate at day 45."
(Show: audit trail entry appearing with sandbox provider, create latency, attempts.)
"Before any draft reaches Dan, the Supervisor re-checks it inside the sandbox: amount recomputed from the ledger, wording checked against policy. This one passed. A draft that fails never reaches him."

**1:20–2:00 — The human approves.**
"Nothing sends itself. Dan reviews the queue: approve, approve, edit this one, hold that one. The only path to sent in the code runs through this approval."
(Show: approval pass, statuses flipping to approved, then sent.)

**2:00–2:35 — The books stay live.**
"The Bookkeeper already invoiced the two completed jobs from the pipeline board and categorized the week's expenses. Collected this month: $52,300. Dan reads one P&L, not a shoebox."
(Show: clients/pipeline boards briefly, P&L figures matching the money board.)

**2:35–3:00 — The artefact, the proof, the offer.**
"Every Friday Dan gets this: one page. What was chased, what landed, what needs his call. And every step is in the audit log. The three agents are listed on Wellknown, claimed and verified, with this run evidence attached, so anyone can check they do what they say."
(Show: weekly report, audit log, agent panel with Wellknown links.)
"We sell this to GTA trades companies as a 30-day pilot: $350, up to 40 open invoices chased, this report every week. If we do not collect at least the fee in overdue invoices, the fee is refunded."

## Fallbacks
- If the live sandbox run stalls past about 20 seconds on camera, narrate over the audit trail of the previous real run (it carries the same evidence) and keep moving; never wait in silence.
- If a sponsor integration was cut under the Sat noon rule, drop its lines from this script the same hour; do not gesture at features that are not in the build.

## Sponsor beats checklist
- Sandcovery: accountless start named, sandbox run live, routing evidence in the audit trail, Supervisor gauntlet.
- Wellknown: three agents listed, claimed, verified, observed live; resolve used for the out-of-scope example only if it shipped.
- Human Potential: the approval pass is the theme beat; say "the agent does the chasing, the owner keeps the judgment" once, plainly.
