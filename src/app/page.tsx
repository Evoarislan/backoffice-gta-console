import Link from 'next/link';

export const metadata = {
  title: 'BackOffice GTA. Overdue invoices, chased for you. You approve every send.',
  description:
    'Invoice chasing for GTA trades companies. Email notice, owner approval, voice reminder, outcome logged. $59 a month, collect at least $59 in 30 days or that month is refunded.',
};

const WORKFLOW = ['Email notice', 'Owner approves', 'Voice call', 'Promise or dispute', 'Audit log'];

const OUTCOMES = ['Pay link sent', 'Promise date', 'Dispute flagged'];

const TIMELINE = [
  {
    when: 'Today',
    title: 'Import open invoices',
    body: 'Connect or import what is already owed. We agree the overdue baseline together, so Day 30 is measured against a real number.',
  },
  {
    when: 'This week',
    title: 'Approve the first chases',
    body: 'You review the first drafts, set the ladder, and approve who gets emailed, texted, or called. Nothing sends without you.',
  },
  {
    when: 'Next week',
    title: 'Chases running',
    body: 'Email notices and voice reminders go out on the ladder you approved. Every outcome lands back in your queue.',
  },
  {
    when: 'Day 30',
    title: 'Collected report',
    body: 'Collected dollars against the baseline, with the guarantee check. Collect at least $59 in overdue invoices or that month is refunded.',
  },
];

const CAPABILITIES = [
  {
    title: 'Approval gate in code',
    body: 'Drafts wait in a queue. No email, text, or call leaves until the owner approves it, and the audit log records every decision.',
  },
  {
    title: 'We never touch the money',
    body: 'Customers pay from a payment link into your own account. No card details are taken on a call, ever.',
  },
  {
    title: 'AI disclosure on every call',
    body: 'The voice names itself as an AI assistant, states the invoice and amount, and offers pay, promise, or dispute. Polite, short, honest.',
  },
  {
    title: 'Guardrails built in',
    body: 'Daily and per-number call caps, wrong-code lockout on the demo trigger, and a 3 minute limit on every call.',
  },
  {
    title: 'Jobber and QuickBooks',
    body: 'Read access to the tools you already run is on the roadmap, labelled as such until it is wired. Import works today.',
    href: '/roadmap',
    cta: 'See the roadmap',
  },
  {
    title: 'Channel sequence',
    body: 'Email carries the paper trail, text gets opened, voice resolves what is left. Right channel, right day, per trade.',
    href: '/channels',
    cta: 'See the channel playbook',
  },
];

const FAQS = [
  {
    q: 'Is this collections?',
    a: 'No. This is first-party accounts receivable admin on behalf of your business. You approve every send, the tone stays polite, and disputes come straight back to you.',
  },
  {
    q: 'Do you take payment on the call?',
    a: 'No. The call confirms the payment link was emailed and offers three outcomes: pay from the link, promise a date, or flag it to the owner.',
  },
  {
    q: 'What does $59 include?',
    a: 'Up to 40 open invoices chased, the approval queue, the audit log, and a weekly owner report. $59 a month, first 30 days as a pilot.',
  },
  {
    q: 'What if it collects nothing?',
    a: 'If we do not collect at least $59 in overdue invoices in your first 30 days, that month is refunded.',
  },
];

export default function LandingPage() {
  return (
    <div className="lf">
      <header className="lf-top">
        <span className="lf-brand">
          <span className="lf-mark" aria-hidden="true">B</span>
          BackOffice GTA
        </span>
        <nav className="lf-nav" aria-label="Sales">
          <Link href="/voice">Voice demo</Link>
          <Link href="/judge">Judge trigger</Link>
          <Link href="/finder">Client Finder</Link>
          <Link href="/today" className="lf-enter">Enter demo</Link>
        </nav>
      </header>

      <section className="lf-hero">
        <div className="lf-hero-copy">
          <p className="lf-eyebrow">For GTA trades owners</p>
          <h1>Overdue invoices, chased for you. You approve every send.</h1>
          <p className="lf-lede">
            Email notice, owner approval, voice reminder, outcome logged. Built for HVAC,
            plumbing, electrical, and roofing shops where the owner is on the tools, not at a
            desk. $59 a month.
          </p>
          <div className="lf-ctas">
            <Link href="/voice" className="lf-btn-primary">Hear the simulated call</Link>
            <Link href="/judge" className="lf-btn-ghost">See the judge trigger</Link>
          </div>
          <p className="lf-note">Demo data is fictional and labelled. We never touch the money.</p>
        </div>

        <div className="lf-stage" aria-label="Demo product cards">
          <article className="lf-card lf-card-main">
            <div className="lf-card-head">
              <span className="lf-chip lf-chip-warn">97 days overdue</span>
              <span className="lf-chip">Demo</span>
            </div>
            <p className="lf-invoice">Invoice NP-1001</p>
            <p className="lf-amount num">$6,850</p>
            <p className="lf-card-body">
              NorthPeak Heating and Air. Email notice sent with a payment link. Voice reminder
              drafted and waiting on the owner.
            </p>
            <div className="lf-approve-row">
              <span className="lf-approve">Approve chase</span>
              <span className="lf-reject">Reject</span>
            </div>
          </article>

          <article className="lf-card lf-card-voice">
            <div className="lf-voice-row">
              <span className="lf-orb" aria-hidden="true" />
              <div>
                <p className="lf-voice-name">Aoede</p>
                <p className="lf-voice-sub">Approved voice, AI disclosed</p>
              </div>
              <span className="lf-chip lf-chip-good">Ready</span>
            </div>
            <p className="lf-card-body">
              Friendly reminder, invoice NP-1001 for $6,850. Pay from the link, promise a date,
              or flag it to Dan.
            </p>
          </article>

          <article className="lf-card lf-card-outcome">
            <p className="lf-outcome-title">Outcome lands back</p>
            <div className="lf-outcomes">
              {OUTCOMES.map((outcome) => (
                <span key={outcome} className="lf-chip lf-chip-good">{outcome}</span>
              ))}
            </div>
            <p className="lf-card-body">Audit log updated. Next follow-up already set.</p>
          </article>
        </div>
      </section>

      <section className="lf-flow" aria-label="Workflow">
        {WORKFLOW.map((step, i) => (
          <span key={step} className="lf-flow-item">
            <span className="lf-flow-chip">{step}</span>
            {i < WORKFLOW.length - 1 ? <span className="lf-flow-arrow" aria-hidden="true">→</span> : null}
          </span>
        ))}
      </section>

      <section className="lf-section" aria-label="Two sides">
        <p className="lf-eyebrow">Two sides. One approval gate.</p>
        <h2>The owner stays in control. The customer gets a polite nudge.</h2>
        <div className="lf-two">
          <article className="lf-panel">
            <h3>Owner side</h3>
            <ul>
              <li>See every draft before it sends</li>
              <li>Approve or reject in seconds</li>
              <li>Watch collected dollars against the baseline</li>
              <li>Full audit log, nothing hidden</li>
            </ul>
            <Link href="/today">Open the owner demo</Link>
          </article>
          <article className="lf-panel lf-panel-alt">
            <h3>Customer side</h3>
            <ul>
              <li>Email notice with a payment link first</li>
              <li>Short voice reminder that names the invoice</li>
              <li>Pay, promise a date, or flag a dispute</li>
              <li>No pressure, no card taken on the call</li>
            </ul>
            <Link href="/voice">Hear how it sounds</Link>
          </article>
        </div>
      </section>

      <section className="lf-section" aria-label="Demo proof and guarantee">
        <p className="lf-eyebrow">Honest proof</p>
        <h2>Demo numbers, labelled demo. Real proof comes from the pilot.</h2>
        <div className="lf-proof">
          <div><strong className="num">$52,300</strong><span>collected this month in the demo data</span></div>
          <div><strong className="num">14</strong><span>overdue invoices in the demo queue</span></div>
          <div><strong className="num">97 days</strong><span>oldest unpaid invoice, NP-1001 at $6,850</span></div>
          <div className="lf-guarantee">
            <strong>$59 guarantee</strong>
            <span>Collect at least $59 in overdue invoices in 30 days or that month is refunded.</span>
          </div>
        </div>
      </section>

      <section className="lf-section" aria-label="Pilot timeline">
        <p className="lf-eyebrow">The pilot, as a calendar</p>
        <h2>Live in a week. Measured at Day 30.</h2>
        <div className="lf-timeline">
          {TIMELINE.map((step) => (
            <article key={step.when} className="lf-time-card">
              <p className="lf-when">{step.when}</p>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lf-section" aria-label="Capabilities">
        <p className="lf-eyebrow">Capabilities</p>
        <h2>Trust is the feature.</h2>
        <div className="lf-caps">
          {CAPABILITIES.map((cap) => (
            <article key={cap.title} className="lf-cap">
              <h3>{cap.title}</h3>
              <p>{cap.body}</p>
              {cap.href ? <Link href={cap.href}>{cap.cta}</Link> : null}
            </article>
          ))}
        </div>
      </section>

      <section className="lf-price" aria-label="Pricing">
        <div>
          <p className="lf-eyebrow">Pricing</p>
          <h2>$59 a month. That is the whole pitch.</h2>
          <p>
            Up to 40 open invoices chased, weekly owner report, approval queue, audit log.
            First 30 days as a pilot, with the $59 collection guarantee.
          </p>
        </div>
        <Link href="/today" className="lf-btn-primary">See it on demo data</Link>
      </section>

      <section className="lf-section" aria-label="Questions">
        <p className="lf-eyebrow">FAQ</p>
        <h2>Straight answers.</h2>
        <div className="lf-faqs">
          {FAQS.map((faq) => (
            <details key={faq.q} className="lf-faq">
              <summary>{faq.q}</summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="lf-foot">
        <span>BackOffice GTA. Demo data is fictional and labelled.</span>
        <span>
          <Link href="/roadmap">Roadmap</Link> · <Link href="/finder">Client Finder</Link> ·{' '}
          <Link href="/today">Owner demo</Link>
        </span>
      </footer>
    </div>
  );
}
