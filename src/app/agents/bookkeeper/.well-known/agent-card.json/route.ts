import { agentCard, jsonResponse } from '@/lib/agents/registry';

export function GET(): Response {
  return jsonResponse(agentCard('bookkeeper'));
}
