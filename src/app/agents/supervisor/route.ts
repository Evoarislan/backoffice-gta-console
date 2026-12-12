import { agentStatus, jsonResponse } from '@/lib/agents/registry';

export function GET(): Response {
  return jsonResponse(agentStatus('supervisor'));
}

export function POST(): Response {
  return jsonResponse(agentStatus('supervisor'));
}
