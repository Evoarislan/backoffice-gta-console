/**
 * Channel tier strategy for invoice chasing.
 *
 * Built around how trades customers actually respond: text first for
 * attention, voice for resolution, email for the paper trail. WhatsApp
 * only where the customer already opted in.
 */

export type ChannelId = 'sms' | 'voice' | 'whatsapp' | 'email';
export type Tier = 'S' | 'A' | 'B' | 'C';
export type CustomerKind = 'residential' | 'commercial' | 'field';

export interface ChannelTier {
  id: ChannelId;
  tier: Tier;
  label: string;
  openLabel: string;
  responseLabel: string;
  /** Bar width for the visual tier list, 0 to 100. */
  score: number;
  bestFor: string;
  role: string;
}

export const CHANNEL_TIERS: ChannelTier[] = [
  {
    id: 'sms',
    tier: 'S',
    label: 'Text / SMS',
    openLabel: '90 to 98% open',
    responseLabel: 'About 45% respond, in minutes',
    score: 96,
    bestFor: 'Residential customers, field crews, small owners on their phone',
    role: 'Default nudge. One short text with the pay link.',
  },
  {
    id: 'voice',
    tier: 'A',
    label: 'AI voice call',
    openLabel: 'Highest resolution per contact',
    responseLabel: '40 to 60% on aged accounts',
    score: 82,
    bestFor: 'Overdue 21 days plus, large invoices, older customers',
    role: 'Escalation. A reminder with a call to action, outcome logged.',
  },
  {
    id: 'whatsapp',
    tier: 'B',
    label: 'WhatsApp',
    openLabel: 'About 95% open where it dominates',
    responseLabel: 'Strong, but opt-in only',
    score: 64,
    bestFor: 'Crews and owners who already chat there',
    role: 'Niche in Canada. Use only with clear opt-in, never cold.',
  },
  {
    id: 'email',
    tier: 'C',
    label: 'Email',
    openLabel: '20 to 25% open',
    responseLabel: 'About 6% respond',
    score: 34,
    bestFor: 'Commercial AP departments, invoice PDF, paper trail',
    role: 'Documentation first. Necessary, not sufficient on its own.',
  },
];

export const TIER_BY_CHANNEL: Record<ChannelId, ChannelTier> = Object.fromEntries(
  CHANNEL_TIERS.map((entry) => [entry.id, entry]),
) as Record<ChannelId, ChannelTier>;

/** Map the existing queue channels onto the tier list. */
export function tierForQueueChannel(channel: 'email' | 'text' | 'call'): ChannelTier {
  if (channel === 'text') return TIER_BY_CHANNEL.sms;
  if (channel === 'call') return TIER_BY_CHANNEL.voice;
  return TIER_BY_CHANNEL.email;
}

export const SEQUENCE = [
  {
    step: 'Day 0 to 7',
    channel: 'Email the invoice',
    detail: 'Full invoice, PDF, and payment link. This is the record AP and the customer file.',
  },
  {
    step: 'Day 8 to 20',
    channel: 'Text the pay link',
    detail: 'S tier attention. Short, one tap to pay, reply STOP to opt out.',
  },
  {
    step: 'Day 21 to 45',
    channel: 'Voice call',
    detail: 'A tier resolution. Reminder with a call to action: pay link, promise date, or dispute.',
  },
  {
    step: 'Day 45 plus',
    channel: 'Voice plus owner review',
    detail: 'Call again only with owner approval. Disputes and do-not-call stop automation.',
  },
];

export const TRADE_PLAYBOOKS = [
  {
    trade: 'Plumbing and HVAC, residential',
    lead: 'Text first',
    detail: 'Homeowners live on their phone. Email the invoice, text the pay link at day 8, voice at day 21 if still unpaid.',
  },
  {
    trade: 'Electrical and commercial work',
    lead: 'Email plus call',
    detail: 'AP departments pay from email and purchase orders. Text the contact as a nudge, voice for aged or large balances.',
  },
  {
    trade: 'Roofing and large tickets',
    lead: 'Call matters most',
    detail: 'Big amounts need a human-feeling conversation. Text the link first so the call can point to it, then call by day 21.',
  },
];

const COMMERCIAL_HINTS = [
  'group', 'management', 'corp', 'condo', 'property', 'services', 'freight',
  'restaurant', 'cafe', 'bakery', 'studio', 'clinic', 'physiotherapy',
  'marina', 'brewing', 'montessori', 'depot', 'hall', 'retirement',
  'market', 'academy', 'boat works', 'dental',
];
const RESIDENTIAL_HINTS = ['homeowners', 'family home', 'townhomes', 'home'];

export function customerKind(customerName: string): CustomerKind {
  const name = customerName.toLowerCase();
  if (RESIDENTIAL_HINTS.some((hint) => name.includes(hint))) return 'residential';
  if (COMMERCIAL_HINTS.some((hint) => name.includes(hint))) return 'commercial';
  return 'field';
}

export interface ChannelRecommendation {
  channel: ChannelId;
  tier: Tier;
  label: string;
  kind: CustomerKind;
  rationale: string;
  timing: string;
}

export function recommendNextChannel(input: {
  daysOverdue: number;
  amount: number;
  customerName: string;
  trade?: string;
}): ChannelRecommendation {
  const kind = customerKind(input.customerName);
  const trade = (input.trade ?? '').toLowerCase();
  const large = input.amount >= 3000;
  const days = input.daysOverdue;

  if (days <= 7) {
    return {
      channel: 'email', tier: 'C', label: 'Email', kind,
      rationale: kind === 'commercial'
        ? 'Early and commercial: AP needs the invoice and paper trail first.'
        : 'Early: email carries the full invoice and pay link for the record.',
      timing: 'Now, then text at day 8 if unpaid',
    };
  }
  if (days <= 20) {
    if (kind === 'commercial' && large) {
      return {
        channel: 'email', tier: 'C', label: 'Email plus text nudge', kind,
        rationale: 'Commercial and large: email AP with the invoice, text the contact so it does not sit in an inbox.',
        timing: 'Now, voice at day 21 if unpaid',
      };
    }
    return {
      channel: 'sms', tier: 'S', label: 'Text / SMS', kind,
      rationale: 'S tier: 90 to 98% open and replies in minutes. Best attention per dollar.',
      timing: 'Now, voice at day 21 if unpaid',
    };
  }
  if (days <= 45) {
    if (large || kind === 'commercial' || trade.includes('roof')) {
      return {
        channel: 'voice', tier: 'A', label: 'AI voice call', kind,
        rationale: 'A tier resolution: aged or large balance needs a conversation that ends in pay link, date, or dispute.',
        timing: 'Now, owner approves the call',
      };
    }
    return {
      channel: 'sms', tier: 'S', label: 'Text / SMS', kind,
      rationale: 'Smaller residential balance: one more S tier text before spending a call on it.',
      timing: 'Now, voice at day 45 if unpaid',
    };
  }
  return {
    channel: 'voice', tier: 'A', label: 'AI voice call', kind,
    rationale: '45 days plus: voice has the highest resolution per contact. Owner reviews before any repeat call.',
    timing: 'Now, owner approves the call',
  };
}

export function draftTierRationale(input: {
  channel: 'email' | 'text' | 'call';
  daysOverdue: number;
  amount: number;
  customerName: string;
}): string {
  const tier = tierForQueueChannel(input.channel);
  const rec = recommendNextChannel(input);
  const match = rec.channel === tier.id || (input.channel === 'text' && rec.channel === 'sms') || (input.channel === 'call' && rec.channel === 'voice');
  return match
    ? `${tier.tier} tier, matches the playbook: ${rec.rationale}`
    : `${tier.tier} tier draft. Playbook next move is ${rec.label}: ${rec.rationale}`;
}
