/**
 * Optional LLM layer. Only runs when GROQ_API_KEY or OPENAI_API_KEY is set.
 * Strict guardrails, short timeout, any failure falls back to scripted.
 * Tests never set keys, so tests make no external calls.
 */
import { OUTCOMES, relayReply } from './script.mjs';

const BANNED = /(collections?|debt collector|credit (score|report)|legal action|sue|court|card number|credit card|cvv|bank account)/i;

export function llmConfig(env = process.env) {
  if (env.GROQ_API_KEY) return { provider:'groq', key:env.GROQ_API_KEY, url:'https://api.groq.com/openai/v1/chat/completions', model:env.GROQ_MODEL ?? 'llama-3.1-8b-instant' };
  if (env.OPENAI_API_KEY) return { provider:'openai', key:env.OPENAI_API_KEY, url:'https://api.openai.com/v1/chat/completions', model:env.OPENAI_MODEL ?? 'gpt-4o-mini' };
  return null;
}

export function guardrailPrompt(ctx, state) {
  return [
    `You are ${ctx.companyName}'s AI assistant on an owner-approved payment reminder call. You already disclosed you are an AI assistant. Never claim to be human.`,
    `Context: caller ${ctx.contactFirstName}, invoice ${ctx.invoiceNumber}, ${ctx.amountLabel}, ${ctx.dueStatusLabel}, owner ${ctx.ownerFirstName}. Overdue notice with payment link already sent by email and text.`,
    `This is a reminder with a call to action, never collections. No threats, no credit or legal talk, never ask for card or bank details, no money taken on the call.`,
    `Reply in at most 2 short spoken sentences, human and concise. Remember the conversation, handle interruptions and messy speech, recover gracefully.`,
    `Close with exactly one outcome when clear: pay-link-sent, promise-date, dispute, do-not-call, wrong-number, callback. Use null outcome only to answer a question (how much, what invoice, who is this) and restate the choices briefly. Already paid or cheque in mail is dispute. Talk to spouse/accountant or call back later is callback.`,
    `Conversation so far: ${JSON.stringify(state?.turns?.slice(-8) ?? [])}`,
    `Return JSON only: {"text":"...","outcome":null or one outcome,"promiseDate":null or "short date phrase"}`,
  ].join('\n');
}

export async function llmReply(ctx, heard, state, { env = process.env, fetchImpl = fetch, timeoutMs = 2500 } = {}) {
  const cfg = llmConfig(env);
  if (!cfg) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(cfg.url, {
      method:'POST', signal:controller.signal,
      headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${cfg.key}` },
      body: JSON.stringify({
        model: cfg.model, temperature: 0.2, max_tokens: 120,
        response_format: { type:'json_object' },
        messages: [
          { role:'system', content: guardrailPrompt(ctx, state) },
          { role:'user', content: String(heard ?? '') },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const parsed = JSON.parse(data?.choices?.[0]?.message?.content ?? '{}');
    const text = String(parsed.text ?? '').trim();
    const outcome = parsed.outcome ?? null;
    if (!text || text.length > 320 || BANNED.test(text)) return null;
    if (outcome !== null && !OUTCOMES.includes(outcome)) return null;
    return { text, outcome, promiseDate: parsed.promiseDate ? String(parsed.promiseDate).slice(0,40) : null, detail:null, source:cfg.provider };
  } catch { return null; } finally { clearTimeout(timer); }
}

/** LLM first when configured, scripted fallback always. */
export async function smartReply(ctx, heard, state, opts) {
  const llm = await llmReply(ctx, heard, state, opts);
  if (llm) {
    if (state) {
      state.turns.push({ speaker:'caller', text:String(heard ?? '') });
      state.turns.push({ speaker:'agent', text:llm.text });
      state.interrupted = false;
      if (llm.outcome) { state.outcome = llm.outcome; state.promiseDate = llm.promiseDate; }
    }
    return llm;
  }
  return relayReply(ctx, heard, state);
}
