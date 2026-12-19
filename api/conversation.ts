// Vercel serverless function: analyses a pasted conversation with the same rule engine the browser uses.
// No model call and no storage: the text is processed in memory and returned.
import { analyzeThread } from '../src/engine/conversation';
import { buildChecklist } from '../src/engine/brief';

const hits = new Map<string, number[]>();
const MAX_CHARS = 30_000;

export default async function handler(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const ip = String(req.headers?.['x-forwarded-for'] || 'local').split(',')[0];
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60_000);
  if (recent.length >= 30) return res.status(429).json({ error: 'Too many requests, please wait a minute' });
  hits.set(ip, [...recent, now]);

  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body;
  const text = typeof body?.text === 'string' ? body.text : '';
  if (text.trim().length < 5) return res.status(400).json({ error: 'Paste a conversation of at least a few words' });
  if (text.length > MAX_CHARS) return res.status(413).json({ error: `The conversation is longer than ${MAX_CHARS} characters` });
  const clients = Array.isArray(body?.clients) ? body.clients.filter((c: unknown) => typeof c === 'string').slice(0, 6) : undefined;

  const r = analyzeThread(text, { clients });
  const a = r.analysis;
  return res.status(200).json({
    format: r.format,
    senders: r.senders,
    clients: r.clients,
    messages: r.messages.map(m => ({ index: m.index, sender: m.sender, time: m.time, start: m.start, end: m.end, text: m.text })),
    events: r.events,
    timeline: r.timeline.map(t => ({ message: t.message.index, client: t.client, items: t.items })),
    readiness: { score: a.readiness, band: a.band },
    counts: a.counts,
    areas: a.areas.map(x => ({ id: x.id, title: x.title, label: x.label, quote: x.quote, question: x.question })),
    tensions: a.tensions,
    brief: r.sections,
    checklist: buildChecklist(a),
    questions: r.questions,
    scopeGrowth: r.scopeGrowth,
  });
}

function safeJson(s: string): any { try { return JSON.parse(s); } catch { return null; } }
