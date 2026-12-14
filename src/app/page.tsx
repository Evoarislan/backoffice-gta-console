import Link from 'next/link';

export const metadata = {
  title: 'BackOffice GTA. Agents chase the invoices. You approve every send.',
  description:
    'Invoice chasing for GTA trades companies. Email, text, then a voice reminder with a call to action. $59 a month, collect at least $59 in 30 days or that month is refunded.',
};

const STEPS = [
  {
    n: '1',
    title: 'The agent drafts the chase',
    body: 'Overdue invoices get a polite ladder: email first, then a text with a payment link, then a voice reminder. Right channel, right day.',
  },
  {
    n: '2',
    title: 'You approve every send',
    body: 'Nothing emails, texts, or calls by itself. You see each draft, approve or reject in seconds, and the audit log records it.',
  },
  {
    n: '3',
    title: 'The outcome lands back',
    body: 'Paid, promise date, or dispute. Every result writes back to the client record with the next follow-up already set.',
  },
];

const FEATURES = [
  {
    title: 'Voice reminder with a call to action',
    body: 'The call itself is the reminder. It names the invoice, states how overdue it is, confirms the payment link was emailed and texted, then offers three outcomes: pay from the link, promise a date, or flag it to the owner. No money is taken on the call.',
    href: '/voice',
    cta: 'Hear the demo call',
  },
  {
    title: 'Channel sequence that gets replies',
    body: 'Text gets opened, email carries the paper trail, voice resolves what is left. Plumbing and HVAC start with text. Commercial accounts get email plus a call. Large roofing tickets get the call sooner.',
    href: '/channels',
    cta: 'See the channel playbook',
  },
  {
    title: 'Finds its own clients',
    body: 'The Client Finder spots GTA trades companies showing invoicing pain: hiring a bookkeeper, billing complaints in reviews, a growing crew. It drafts the pitch. You approve before anything sends.',
    href: '/finder',
    cta: 'See Client Finder',
  },
];

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-top">
        <span className="landing-brand">BackOffice GTA</span>
        <nav className="landing-topnav" aria-label="Sales">
          <Link href="/voice">Voice demo</Link>
          <Link href="/finder">Client Finder</Link>
          <Link href="/today" className="landing-enter">
            Enter demo
          </Link>
        </nav>
      </header>

      <section className="hero">
        <p className="hero-eyebrow">For GTA trades owners</p>
        <h1>You did the work. The invoice is still sitting there.</h1>
        <p className="hero-lede">
          You are on a ladder, not at a desk. Overdue invoices pile up because nobody has time to
          chase them politely and often. BackOffice GTA chases them for you. Agents draft, you
          approve every send, and we never touch the money.
        </p>
        <div className="hero-ctas">
          <Link href="/today" className="btn-primary">
            Enter the demo
          </Link>
          <Link href="/voice" className="btn-ghost">
            Hear the voice reminder
          </Link>
        </div>
        <div className="hero-stats" aria-label="Demo company figures">
          <div>
            <strong>$38,450</strong>
            <span>overdue across 14 invoices at the demo company</span>
          </div>
          <div>
            <strong>97 days</strong>
            <span>oldest unpaid invoice, still unchased before the agent</span>
          </div>
          <div>
            <strong>$52,300</strong>
            <span>collected this month once the ladder runs</span>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-label="How it works">
        <h2>Agents chase the invoices. You approve every send.</h2>
        <div className="step-grid">
          {STEPS.map((step) => (
            <article key={step.n} className="step-card">
              <span className="step-num">{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section" aria-label="What is inside">
        <h2>Built for how trades actually get paid</h2>
        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <article key={feature.title} className="feature-card">
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
              <Link href={feature.href}>{feature.cta}</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="price-band" aria-label="Pricing">
        <div>
          <p className="hero-eyebrow">Pricing</p>
          <h2>$59 a month. That is the whole pitch.</h2>
          <p>
            Up to 40 open invoices chased, weekly owner report, approval queue, audit log. If we
            do not collect at least $59 in overdue invoices in your first 30 days, that month is
            refunded.
          </p>
        </div>
        <Link href="/today" className="btn-primary">
          See it on demo data
        </Link>
      </section>

      <footer className="landing-foot">
        <span>BackOffice GTA. Demo data is fictional and labelled.</span>
        <span>
          <Link href="/roadmap">Roadmap</Link> · <Link href="/today">Owner demo</Link>
        </span>
      </footer>
    </div>
  );
}
