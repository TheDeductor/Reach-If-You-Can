import { z } from 'zod';
import { MemoryTag, Tone } from '../game/state';

export const AI_TIMEOUT_MS = 5000;
export const MAX_PLAYER_TEXT_CHARS = 200;

export interface NpcReply {
  reply: string;
  tone: Tone;
}

export interface NpcRequestContext {
  npcId: 'raju' | 'rohan' | 'sharma' | 'kaka' | 'yadav';
  persona: string;
  situation: string;
  decision: string;
  price?: number;
  turn?: number;
  memory: readonly MemoryTag[];
  playerText: string;
}

export interface AiResult<T> {
  data: T;
  offline: boolean;
  reason?: string;
}

const NpcEnvelopeSchema = z.object({
  ok: z.literal(true),
  fallback: z.literal(false),
  data: z.object({
    reply: z.string().min(1).max(320),
    tone: z.enum(['polite', 'funny', 'neutral', 'rude']),
  }),
});

export function sanitizePlayerText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_PLAYER_TEXT_CHARS);
}

export async function postAiRaw(
  kind: 'npc' | 'director' | 'saathi' | 'report',
  context: unknown,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = AI_TIMEOUT_MS,
): Promise<{ ok: true; payload: unknown } | { ok: false; reason: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchImpl('/api/ai', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind, context }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { ok: false, reason: `http_${res.status}` };
    }

    const payload: unknown = await res.json();
    return { ok: true, payload };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, reason: 'timeout' };
    }
    return { ok: false, reason: 'network_error' };
  } finally {
    clearTimeout(timer);
  }
}

export async function requestNpcReply(
  context: NpcRequestContext,
  fallback: NpcReply,
  fetchImpl: typeof fetch = fetch,
): Promise<AiResult<NpcReply>> {
  const safeContext = {
    ...context,
    memory: context.memory.slice(-8),
    playerText: sanitizePlayerText(context.playerText),
  };

  const res = await postAiRaw('npc', safeContext, fetchImpl);
  if (!res.ok) {
    return { data: fallback, offline: true, reason: res.reason };
  }

  const parsed = NpcEnvelopeSchema.safeParse(res.payload);
  if (!parsed.success) {
    return { data: fallback, offline: true, reason: 'fallback_or_bad_schema' };
  }

  return { data: parsed.data.data, offline: false };
}
