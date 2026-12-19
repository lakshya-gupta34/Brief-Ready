import type { Finding, Kind } from '../engine';
import { locateQuote } from '../engine';

export interface AiItem { kind: string; label: string; quote: string; note?: string }
export interface AiResult { accepted: Finding[]; rejected: { quote: string; reason: string }[] }

const KINDS: Kind[] = ['deliverable', 'feature', 'constraint', 'date', 'responsibility'];

/** Trust gate: an AI suggestion is only kept if its quote really appears in the pasted request. */
export function verifyAiItems(text: string, items: AiItem[], existing: Finding[], replyStart: number | null = null): AiResult {
  const accepted: Finding[] = [];
  const rejected: AiResult['rejected'] = [];
  items.forEach((it, i) => {
    const quote = String(it?.quote ?? '');
    const kind = it?.kind as Kind;
    if (!KINDS.includes(kind)) return void rejected.push({ quote, reason: 'Unknown kind' });
    const sp = locateQuote(text, quote);
    if (!sp) return void rejected.push({ quote, reason: 'Quote not found in the request' });
    if (existing.some(e => e.start !== null && e.start < sp.end && sp.start < e.end!)) return void rejected.push({ quote, reason: 'Already found by the rules' });
    accepted.push({
      id: `ai-${i}`, kind, label: it.label === 'unclear' ? 'unclear' : 'confirmed', title: `${kind[0].toUpperCase()}${kind.slice(1)}: ${sp.quote}`,
      quote: sp.quote, start: sp.start, end: sp.end, note: it.note || 'Suggested by AI and verified against the text.', confidence: 0.6,
      source: 'ai', origin: replyStart !== null && sp.start >= replyStart ? 'reply' : 'request',
    });
  });
  return { accepted, rejected };
}

export async function fetchAi(text: string): Promise<AiItem[]> {
  const res = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
  if (res.status === 501) throw new Error('AI assist is not configured on this server (no API key set, see the README).');
  if (!res.ok) throw new Error('AI assist is not available here.');
  const data = await res.json();
  return Array.isArray(data.items) ? data.items : [];
}
