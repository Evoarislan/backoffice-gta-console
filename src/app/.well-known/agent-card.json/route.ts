import { jsonResponse, suiteCard } from '@/lib/agents/registry';

export function GET(): Response {
  return jsonResponse(suiteCard());
}
