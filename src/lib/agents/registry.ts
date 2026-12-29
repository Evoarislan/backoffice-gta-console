/**
 * The three agents this console shows. One definition feeds the public agent
 * cards, the status endpoints and the run evidence page, so the claims stay the
 * same everywhere.
 *
 * Claims are trimmed to what the build can back. Each sentence names something
 * the app or the committed run record actually does.
 */

export type AgentSlug = 'chaser' | 'bookkeeper' | 'supervisor';

export const SITE_ORIGIN = 'https://backoffice-gta-console.vercel.app';
export const DOCS_URL = 'https://github.com/Evoarislan/backoffice-gta-console';
export const VERSION = '0.1.0';

export interface AgentSkill {
  id: string;
  name: string;
  description: string;
  tags: string[];
}

export interface AgentRunReference {
  /** One short line about when this agent last did its job. */
  status: string;
  /** Timestamp in ISO form when a real run record exists, otherwise null. */
  at: string | null;
  summary: string;
  /** Public page that shows the evidence. */
  evidence: string;
  /** Committed record in the repository, when there is one. */
  record: string | null;
}

export interface AgentDefinition {
  slug: AgentSlug;
  name: string;
  role: string;
  description: string;
  skills: AgentSkill[];
  lastRun: AgentRunReference;
}

export const AGENTS: Record<AgentSlug, AgentDefinition> = {
  chaser: {
    slug: 'chaser',
    name: 'Chaser',
    role: 'Drafts each invoice chase step up a three step ladder.',
    description:
      'Drafts chase messages for overdue invoices and moves each one up a three step ladder: an email at 7 days, a short text message at 21 days, and a call script at 45 days. Every draft waits in the approval queue for a human yes. In production the Chaser runs inside a Sandcovery sandbox. One live sandbox run on Dec 11, 2026 checked 14 overdue invoices and drafted 12 chase emails. Runs in this demo build are simulated on the app server, not in a sandbox.',
    skills: [
      {
        id: 'chase-ladder-drafting',
        name: 'Chase ladder drafting',
        description:
          'Drafts the next chase step for each overdue invoice at the rung that has come due: an email, a short text message, or a call script the owner reads. Drafts never send or call by themselves. In production this runs inside a Sandcovery sandbox.',
        tags: ['invoicing', 'invoice chasing', 'drafts', 'sandcovery'],
      },
    ],
    lastRun: {
      status: 'Live Sandcovery sandbox run recorded on Dec 11, 2026.',
      at: '2026-12-11T18:09:24Z',
      summary:
        'Checked 14 overdue invoices worth $38,450 and drafted 12 chase emails inside a Sandcovery sandbox. No email was sent. The sandbox was destroyed after the run.',
      evidence: `${SITE_ORIGIN}/agents/evidence`,
      record: `${DOCS_URL}/blob/main/agents/sandcovery-live-evidence.json`,
    },
  },
  bookkeeper: {
    slug: 'bookkeeper',
    name: 'Bookkeeper',
    role: 'Summarizes money collected, outstanding, overdue and profit and loss from the ledger.',
    description:
      'Reads the company ledger and builds the money summaries: collected this month, outstanding, overdue and profit and loss. The figures come from the seeded demo ledger that ships with this console. The Bookkeeper keeps no separate run log, so its numbers are the evidence.',
    skills: [
      {
        id: 'ledger-summary',
        name: 'Ledger summary',
        description:
          'Reads invoices, payments and expenses, then reports money collected this month, outstanding, overdue, the aging spread and profit and loss.',
        tags: ['ledger', 'bookkeeping', 'cash', 'profit and loss'],
      },
    ],
    lastRun: {
      status: 'No scheduled run. Builds the summaries when a money page is opened.',
      at: null,
      summary:
        'The Bookkeeper reads the ledger on each request and keeps no run record of its own. The Money board and Reports pages show what it worked out.',
      evidence: `${SITE_ORIGIN}/reports`,
      record: null,
    },
  },
  supervisor: {
    slug: 'supervisor',
    name: 'Supervisor',
    role: 'Keeps the audit log and enforces the approval gate.',
    description:
      'Enforces the approval gate and keeps the audit log. A draft can move from drafted to approved or rejected, and from approved to sent. Every other move is blocked, including any send straight from drafted or rejected. Nothing sends without a human yes, and there is no bulk approve.',
    skills: [
      {
        id: 'approval-gate',
        name: 'Approval gate',
        description:
          'Allows drafted to approved or rejected, and approved to sent. Blocks every other status change. No bulk approve and no send path for a drafted or rejected draft.',
        tags: ['approval', 'gate', 'controls'],
      },
      {
        id: 'audit-log',
        name: 'Audit log',
        description:
          'Records approvals, rejections, sends and agent runs in one audit log, newest first, with the actor, the target and the time.',
        tags: ['audit', 'log', 'records'],
      },
    ],
    lastRun: {
      status: 'Checks every approve, reject and send request. No scheduled run.',
      at: null,
      summary:
        'The Supervisor sits on the request path, not on a timer. The audit log shows the decisions it allowed and the gate note on the queue explains the rule it applies.',
      evidence: `${SITE_ORIGIN}/queue`,
      record: null,
    },
  },
};

export const AGENT_ORDER: AgentSlug[] = ['chaser', 'bookkeeper', 'supervisor'];

export function agentCardPath(slug: AgentSlug): string {
  return `/agents/${slug}/.well-known/agent-card.json`;
}

export function agentStatusPath(slug: AgentSlug): string {
  return `/agents/${slug}`;
}

/** The public agent card. Origin and repo links point at the real site and repo. */
export function agentCard(slug: AgentSlug) {
  const agent = AGENTS[slug];

  return {
    name: agent.name,
    description: agent.description,
    version: VERSION,
    origin: SITE_ORIGIN,
    url: `${SITE_ORIGIN}${agentStatusPath(slug)}`,
    documentationUrl: DOCS_URL,
    provider: {
      organization: 'BackOffice GTA',
      url: DOCS_URL,
    },
    capabilities: {
      streaming: false,
      pushNotifications: false,
      stateTransitionHistory: false,
    },
    defaultInputModes: ['application/json'],
    defaultOutputModes: ['application/json'],
    skills: agent.skills,
    lastRunEvidence: agent.lastRun.evidence,
  };
}

/**
 * The root card for the whole suite. Wellknown only accepts a card at
 * /.well-known/agent-card.json on the agent's own origin, so this sits at the
 * site root and points at the three agents.
 */
export function suiteCard() {
  return {
    name: 'BackOffice GTA',
    description:
      'An operator console for a done for you invoice chasing service for GTA trades companies. Three agents do the work. The Chaser drafts the next chase step up a three step ladder for overdue invoices: an email, a text message, then a call script. The Bookkeeper summarizes money collected, outstanding, overdue and profit and loss from the ledger. The Supervisor enforces the approval gate and keeps the audit log. Every chase draft waits in the queue for a human yes. There is no bulk approve and no send path for a drafted or rejected draft. In production the Chaser runs inside a Sandcovery sandbox. One live sandbox run on Dec 11, 2026 checked 14 overdue invoices worth $38,450 and drafted 12 chase emails. No email was sent and the sandbox was destroyed after the run. Runs in this demo build are simulated on the app server, not in a sandbox.',
    version: VERSION,
    origin: SITE_ORIGIN,
    url: `${SITE_ORIGIN}/agents/evidence`,
    documentationUrl: DOCS_URL,
    provider: {
      organization: 'BackOffice GTA',
      url: DOCS_URL,
    },
    capabilities: {
      streaming: false,
      pushNotifications: false,
      stateTransitionHistory: false,
    },
    defaultInputModes: ['application/json'],
    defaultOutputModes: ['application/json'],
    skills: AGENT_ORDER.flatMap((slug) => AGENTS[slug].skills),
    pricing: {
      amount: 59,
      billingPeriod: 'month',
      currency: null,
      currencyNote:
        'Published price is $59 a month without a named currency. Do not assume CAD or USD. Confirm currency with the owner before purchase or quoting.',
      includes:
        'Up to 40 open invoices chased, approval queue, audit log, weekly owner report. First 30 days as a pilot. Collect at least $59 in overdue invoices in the first 30 days or that month is refunded.',
    },
    contact: {
      url: DOCS_URL,
      note: 'No public contact email is published. Use the source repository or the demo pages. Do not invent a contact address.',
      demo: `${SITE_ORIGIN}/today`,
      judgeTrigger: `${SITE_ORIGIN}/judge`,
    },
    demoData:
      'Demo data on this site is fictional and labelled demo. Figures such as $52,300 collected and invoice NP-1001 for $6,850 are demo data, not customer results.',
    agents: AGENT_ORDER.map((slug) => ({
      name: AGENTS[slug].name,
      description: AGENTS[slug].role,
      card: `${SITE_ORIGIN}${agentCardPath(slug)}`,
      status: `${SITE_ORIGIN}${agentStatusPath(slug)}`,
    })),
    lastRunEvidence: `${SITE_ORIGIN}/agents/evidence`,
  };
}

/** The small status answer for one agent. */
export function agentStatus(slug: AgentSlug) {
  const agent = AGENTS[slug];

  return {
    name: agent.name,
    version: VERSION,
    role: agent.role,
    status: 'ready',
    card: `${SITE_ORIGIN}${agentCardPath(slug)}`,
    documentationUrl: DOCS_URL,
    lastRun: agent.lastRun,
  };
}

export function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
