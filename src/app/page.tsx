import Link from 'next/link';

export const metadata = {
  title: 'BackOffice GTA. Overdue invoices, chased for you. You approve every send.',
  description:
    'Invoice chasing for GTA trades companies. Email notice, owner approval, voice reminder, outcome logged. CAD $59 a month, collect at least CAD $59 in 30 days or that month is refunded.',
};

const WORKFLOW = ['Email notice', 'Owner approves', 'Voice call', 'Promise or dispute', 'Audit log'];

const TIMELINE = [
  { when: 'Today', title: 'Import open invoices', body: 'Connect or import what is already owed. We agree the overdue baseline together, so Day 30 is measured against a real number.' },
  { when: 'This week', title: 'Approve the first chases', body: 'You review the first drafts, set the ladder, and approve who gets emailed or called. Nothing sends without you.' },
  { when: 'Next week', title: 'Chases running', body: 'Email notices and voice reminders go out on the ladder you approved. Every outcome lands back in your queue.' },
  { when: 'Day 30', title: 'Collected report', body: 'Collected dollars against the baseline, with the guarantee check. Collect at least CAD $59 in overdue invoices or that month is refunded.' },
];

const CAPABILITIES = [
  { title: 'Approval gate in code', body: 'Drafts wait in a queue. No email or call leaves until the owner approves it, and the audit log records every decision.' },
  { title: 'We never touch the money', body: 'Customers pay from a payment link into your own account. No card details are taken on a call, ever.' },
  { title: 'AI disclosure on every call', body: 'The voice names itself as an AI assistant, states the invoice and amount, and offers pay, promise, or dispute. Polite, short, honest.' },
  { title: 'Guardrails built in', body: 'Daily and per-number call caps, wrong-code lockout on the demo trigger, and a 3 minute limit on every call.' },
  { title: 'Jobber and QuickBooks', body: 'Read access to the tools you already run is on the roadmap, labelled as such until it is wired. Import works today.', href: '/roadmap', cta: 'See the roadmap' },
  { title: 'Channel sequence', body: 'Email carries the paper trail, voice resolves what is left. Right channel, right day, per trade.', href: '/channels', cta: 'See the channel playbook' },
];

const FAQS = [
  { q: 'Is this collections?', a: 'No. This is first-party accounts receivable admin on behalf of your business. You approve every send, the tone stays polite, and disputes come straight back to you.' },
  { q: 'Do you take payment on the call?', a: 'No. The call confirms the payment link was emailed and offers three outcomes: pay from the link, promise a date, or flag it to the owner.' },
  { q: 'What does CAD $59 include?', a: 'Up to 40 open invoices chased, the approval queue, the audit log, and a weekly owner report. CAD $59 a month, first 30 days as a pilot.' },
  { q: 'What if it collects nothing?', a: 'If we do not collect at least CAD $59 in overdue invoices in your first 30 days, that month is refunded.' },
];

const JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'BackOffice GTA',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: 'https://backoffice-gta-console.vercel.app/',
    description:
      'Owner-approved invoice chasing for GTA trades companies. Email notice, owner approval, voice reminder with AI disclosure, outcome logged. Demo data is fictional and labelled demo.',
    provider: {
      '@type': 'Organization',
      name: 'BackOffice GTA',
      url: 'https://backoffice-gta-console.vercel.app/',
      sameAs: ['https://github.com/Evoarislan/backoffice-gta-console'],
    },
    offers: {
      '@type': 'Offer',
      price: '59',
      priceCurrency: 'CAD',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: '59',
        priceCurrency: 'CAD',
        unitText: 'month',
        description:
          'Published price is CAD $59 a month. Up to 40 open invoices chased, approval queue, audit log, weekly owner report. First 30 days as a pilot.',
      },
      url: 'https://backoffice-gta-console.vercel.app/#pricing',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  },
];

export default function LandingPage() {
  return (
    <div className="lk">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <div className="lk-blob lk-b1" aria-hidden="true" />
      <div className="lk-blob lk-b2" aria-hidden="true" />
      <div className="lk-wrap">
        <header className="lk-nav">
          <Link href="/" className="lk-logo">BackOffice<span>.</span></Link>
          <nav className="lk-links" aria-label="Sales">
            <a href="#how">How it works</a>
            <Link href="/today">Owner demo</Link>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <Link href="/voice" className="lk-nav-cta">Hear the call</Link>
        </header>

        <section className="lk-hero">
          <p className="lk-eyebrow">For GTA trades owners · CAD $59 a month</p>
          <h1>Overdue invoices, chased for you. <em>You approve every send.</em></h1>
          <p className="lk-sub">
            Email notice, owner approval, a polite voice reminder, outcome logged.
            Built for owners on the tools, not at a desk.
          </p>
          <div className="lk-btns">
            <Link href="/voice" className="lk-btn lk-btn-dark">Hear the simulated call</Link>
            <Link href="/today" className="lk-btn lk-btn-light">Open the owner demo</Link>
          </div>
          <p className="lk-note">Demo data is fictional and labelled. We never touch the money.</p>

          <div className="lk-stage" aria-label="Demo product cards">
            <article className="lk-main">
              <div className="lk-row">
                <span className="lk-tag">97 days overdue</span>
                <span className="lk-tag lk-tag-demo">Demo</span>
              </div>
              <p className="lk-inv">Invoice NP-1001</p>
              <p className="lk-amt num">$6,850</p>
              <p className="lk-who">
                NorthPeak Heating and Air. Email notice sent with a payment link.
                Voice reminder drafted and waiting on the owner.
              </p>
              <div className="lk-actions">
                <span className="lk-approve">Approve chase</span>
                <span className="lk-reject">Reject</span>
              </div>
            </article>

            <article className="lk-float lk-f1">
              <h4>Approved voice</h4>
              <div className="lk-voice">
                <span className="lk-dot" aria-hidden="true">A</span>
                <span><strong>Aoede</strong><small>AI disclosed on every call</small></span>
              </div>
              <p>&ldquo;Friendly reminder, invoice NP-1001 for $6,850. Pay from the link, promise a date, or flag it to Dan.&rdquo;</p>
            </article>

            <article className="lk-float lk-f2">
              <h4>Outcome lands back</h4>
              <div>
                <span className="lk-pill lk-p-green">Pay link sent</span>
                <span className="lk-pill lk-p-blue">Promise date</span>
                <span className="lk-pill lk-p-amber">Dispute flagged</span>
              </div>
              <p>Audit log updated. Next follow-up already set.</p>
            </article>
          </div>

          <div className="lk-chips" id="how" aria-label="Workflow">
            {WORKFLOW.map((step, i) => (
              <span key={step} className="lk-chip"><b>{i + 1}</b> {step}</span>
            ))}
          </div>
        </section>

        <section className="lk-section">
          <h2>Two sides.<br />One approval gate.</h2>
          <p className="lk-secsub">The owner stays in control. The customer gets a polite nudge.</p>
          <div className="lk-cards">
            <article className="lk-card lk-card-blue">
              <h3>Owner side</h3>
              <ul>
                <li>See every draft before it sends</li>
                <li>Approve or reject in seconds</li>
                <li>Watch collected dollars against the baseline</li>
                <li>Full audit log, nothing hidden</li>
              </ul>
              <Link href="/today" className="lk-card-link">Open the owner demo</Link>
            </article>
            <article className="lk-card lk-card-green">
              <h3>Customer side</h3>
              <ul>
                <li>Email notice with a payment link first</li>
                <li>Short voice reminder that names the invoice</li>
                <li>Pay, promise a date, or flag a dispute</li>
                <li>No pressure, no card taken on the call</li>
              </ul>
              <Link href="/voice" className="lk-card-link">Hear how it sounds</Link>
            </article>
          </div>
        </section>

        <section className="lk-section">
          <h2>Demo numbers, labelled demo.<br />Real proof comes from the pilot.</h2>
          <div className="lk-proof">
            <div><strong className="num">$52,300</strong><span>collected this month in the demo data</span></div>
            <div><strong className="num">14</strong><span>overdue invoices in the demo queue</span></div>
            <div><strong className="num">97 days</strong><span>oldest unpaid invoice, NP-1001 at $6,850</span></div>
          </div>
        </section>

        <section className="lk-section">
          <h2>Live in a week.<br />Measured at Day 30.</h2>
          <p className="lk-secsub">The pilot, as a calendar. Baseline agreed up front, guarantee checked at the end.</p>
          <div className="lk-timeline">
            {TIMELINE.map((step) => (
              <article key={step.when} className="lk-time">
                <p className="lk-when">{step.when}</p>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="lk-section">
          <h2>Trust is the feature.</h2>
          <div className="lk-caps">
            {CAPABILITIES.map((cap) => (
              <article key={cap.title} className="lk-cap">
                <h3>{cap.title}</h3>
                <p>{cap.body}</p>
                {cap.href ? <Link href={cap.href}>{cap.cta}</Link> : null}
              </article>
            ))}
          </div>
        </section>

        <section className="lk-price" id="pricing">
          <p className="lk-price-big">CAD $59 a month.</p>
          <p>
            That is the whole pitch. Up to 40 open invoices chased, weekly owner report,
            approval queue, audit log. Collect at least CAD $59 in 30 days or that month is refunded.
          </p>
          <Link href="/today" className="lk-btn lk-btn-white">See it on demo data</Link>
        </section>

        <section className="lk-section" id="faq">
          <h2>Straight answers.</h2>
          <div className="lk-faqs">
            {FAQS.map((faq) => (
              <details key={faq.q} className="lk-faq">
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        <footer className="lk-foot">
          <span>BackOffice GTA. Demo data is fictional and labelled.</span>
          <span>
            <Link href="/roadmap">Roadmap</Link> · <Link href="/finder">Client Finder</Link> ·{' '}
            <Link href="/judge">Judge trigger</Link> · <Link href="/today">Owner demo</Link> ·{' '}
            <a href="https://github.com/Evoarislan/backoffice-gta-console">GitHub</a> ·{' '}
            <a href="/llms.txt">llms.txt</a> · <a href="/.well-known/agent-card.json">Agent card</a>
          </span>
        </footer>
      </div>
    </div>
  );
}
