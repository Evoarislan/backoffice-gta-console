import { agentStatus, jsonResponse } from '@/lib/agents/registry';

export function GET(): Response {
  return jsonResponse(agentStatus('chaser'));
}

export function POST(): Response {
  return jsonResponse(agentStatus('chaser'));
}
