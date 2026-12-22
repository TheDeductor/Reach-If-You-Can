import { z } from 'zod';
import { EventId, MemoryTag, Tone, TransportId } from '../game/state';

export const AI_TIMEOUT_MS = 7500;
export const MAX_PLAYER_TEXT_CHARS = 200;

export interface NpcReply {
  reply: string;
  tone: Tone;
}

export interface DirectorReply {
  eventId: EventId;
  narration: string;
}

export interface SaathiReply {
  advice: string;
}

export interface ReportReply {
  headline: string;
  story: string;
  tip: string;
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

export interface DirectorRequestContext {
  transport: TransportId;
  time: string;
  money: number;
  energy: number;
  battery: number;
  memory: readonly MemoryTag[];
  eligibleEvents: ReadonlyArray<{ id: EventId; description: string }>;
}

export interface SaathiRequestContext {
  time: string;
  minutesLeft: number;
  money: number;
  energy: number;
  battery: number;
  phase: string;
  routes: ReadonlyArray<{
    label: string;
    rupees: string;
    minutes: number;
    energyCost: number;
    available: boolean;
  }>;
}

export interface ReportRequestContext {
  endingId: string;
  endingTitle: string;
  endingSubtitle: string;
  arrivalTime: string;
  money: number;
  energy: number;
  battery: number;
  memory: readonly MemoryTag[];
  log: ReadonlyArray<{ time: string; text: string }>;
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

const DirectorEnvelopeSchema = z.object({
  ok: z.literal(true),
  fallback: z.literal(false),
  data: z.object({
    eventId: z.string().min(1).max(40),
    narration: z.string().min(1).max(320),
  }),
});

const SaathiEnvelopeSchema = z.object({
  ok: z.literal(true),
  fallback: z.literal(false),
  data: z.object({
    advice: z.string().min(1).max(320),
  }),
});

const ReportEnvelopeSchema = z.object({
  ok: z.literal(true),
  fallback: z.literal(false),
  data: z.object({
    headline: z.string().min(1).max(120),
    story: z.string().min(1).max(700),
    tip: z.string().min(1).max(200),
  }),
});

const FallbackEnvelopeSchema = z.object({
  ok: z.literal(false),
  fallback: z.boolean().optional(),
  reason: z.string().min(1).max(80).optional(),
});

function extractFallbackReason(payload: unknown): string {
  const fb = FallbackEnvelopeSchema.safeParse(payload);
  return fb.success && fb.data.reason ? fb.data.reason : 'fallback_or_bad_schema';
}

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
    return { data: fallback, offline: true, reason: extractFallbackReason(res.payload) };
  }

  return { data: parsed.data.data, offline: false };
}

export async function requestDirector(
  context: DirectorRequestContext,
  fallback: DirectorReply,
  fetchImpl: typeof fetch = fetch,
): Promise<AiResult<DirectorReply>> {
  const eligibleIds = new Set<string>(context.eligibleEvents.map((e) => e.id));
  const safeContext = {
    ...context,
    memory: context.memory.slice(-8),
  };

  const res = await postAiRaw('director', safeContext, fetchImpl);
  if (!res.ok) {
    return { data: fallback, offline: true, reason: res.reason };
  }

  const parsed = DirectorEnvelopeSchema.safeParse(res.payload);
  if (!parsed.success) {
    return { data: fallback, offline: true, reason: extractFallbackReason(res.payload) };
  }

  if (!eligibleIds.has(parsed.data.data.eventId)) {
    return { data: fallback, offline: true, reason: 'ineligible_event' };
  }

  return {
    data: {
      eventId: parsed.data.data.eventId as EventId,
      narration: parsed.data.data.narration,
    },
    offline: false,
  };
}

export async function requestSaathi(
  context: SaathiRequestContext,
  fallback: SaathiReply,
  fetchImpl: typeof fetch = fetch,
): Promise<AiResult<SaathiReply>> {
  const res = await postAiRaw('saathi', context, fetchImpl);
  if (!res.ok) {
    return { data: fallback, offline: true, reason: res.reason };
  }

  const parsed = SaathiEnvelopeSchema.safeParse(res.payload);
  if (!parsed.success) {
    return { data: fallback, offline: true, reason: extractFallbackReason(res.payload) };
  }

  return { data: parsed.data.data, offline: false };
}

export async function requestReport(
  context: ReportRequestContext,
  fallback: ReportReply,
  fetchImpl: typeof fetch = fetch,
): Promise<AiResult<ReportReply>> {
  const safeContext = {
    ...context,
    memory: context.memory.slice(-8),
    log: context.log.slice(-30),
  };

  const res = await postAiRaw('report', safeContext, fetchImpl);
  if (!res.ok) {
    return { data: fallback, offline: true, reason: res.reason };
  }

  const parsed = ReportEnvelopeSchema.safeParse(res.payload);
  if (!parsed.success) {
    return { data: fallback, offline: true, reason: extractFallbackReason(res.payload) };
  }

  return { data: parsed.data.data, offline: false };
}
