import type { Analysis, BriefSection, Finding } from '../engine/types';
import type { Message } from '../engine/thread';
import type { ThreadEvent } from '../engine/conversation';
import { cap } from '../engine/util';
import type { Answer } from '../questionnaire/form';

export type LineStatus = 'confirmed' | 'changed' | 'unclear' | 'tbc' | 'note';
export interface ExportLine {
  text: string;
  /** The client's own words. Present on every confirmed, changed and unclear line. */
  quote: string | null;
  /** Where those words come from: the request, a message in the conversation, a questionnaire answer. */
  source: string;
  status: LineStatus;
}
export interface ExportSection { id: string; title: string; lines: ExportLine[] }
export interface ExportDoc {
  title: string;
  project: string;
  prepared: string;
  mode: 'request' | 'thread';
  readiness: { score: number; band: string };
  counts: { confirmed: number; unclear: number; missing: number };
  sections: ExportSection[];
  answers: { n: number; question: string; answer: string }[];
  notes: ExportLine[];
  audit: { quoted: number; assumptions: number; tbc: number };
}

export interface ExportInput {
  analysis: Analysis;
  mode: 'request' | 'thread';
  project: string;
  /** Messages of the conversation (thread mode). */
  messages?: Message[];
  events?: ThreadEvent[];
  /** Questionnaire answers and where each one sits inside the reply text. */
  answers?: Answer[];
  replyParts?: { id: string; q: string; start: number; end: number }[];
  /** The brief sections shown on screen and what the user typed over them. */
  sections?: BriefSection[];
  edits?: Record<string, string>;
  now?: Date;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const stamp = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

export function buildExportDoc(inp: ExportInput): ExportDoc {
  const a = inp.analysis;
  const msgAt = (pos: number) => inp.messages?.find(m => pos >= m.start && pos < m.end);
  const sourceOf = (f: { start: number | null }): string => {
    if (f.start === null) return '';
    if (inp.mode === 'thread') {
      const m = msgAt(f.start);
      if (m?.sender === 'Questionnaire') return 'Questionnaire answers';
      return m ? `Message ${m.index + 1}, ${m.sender}${m.time ? `, ${m.time}` : ''}` : 'Conversation';
    }
    if (a.replyStart !== null && f.start >= a.replyStart) {
      const rel = f.start - a.replyStart;
      const i = inp.replyParts?.findIndex(p => rel >= p.start && rel < p.end) ?? -1;
      return i >= 0 ? `Questionnaire answer ${inp.replyParts!.findIndex(p => p.id === inp.replyParts![i].id) + 1}` : 'Client reply';
    }
    return 'Original request';
  };

  const line = (f: Finding, text: string, status: LineStatus = 'confirmed'): ExportLine => ({ text, quote: f.quote, source: sourceOf(f), status });
  const confirmed = (kind: string, pred: (f: Finding) => boolean = () => true) => a.findings.filter(f => f.kind === kind && f.label === 'confirmed' && f.quote !== null && pred(f));

  const sections: ExportSection[] = [];
  const add = (id: string, title: string, lines: ExportLine[]) => { if (lines.length) sections.push({ id, title, lines }); };

  add('deliverables', 'Deliverables', confirmed('deliverable').map(f => line(f, cap(f.quote!))));
  add('features', 'Features', confirmed('feature').map(f => line(f, f.title)));
  add('constraints', 'Constraints and requirements', a.findings.filter(f => f.kind === 'constraint' && f.quote !== null).map(f => line(f, f.title)));
  add('timeline', 'Timeline', confirmed('date').map(f => line(f, f.title.replace(/^Date: /, ''))));
  add('responsibilities', 'Responsibilities', confirmed('responsibility').map(f => line(f, f.title)));

  if (inp.events?.length) {
    const msgs = inp.messages ?? [];
    const ref = (r: { msg: number }) => { const m = msgs[r.msg]; return m ? `Message ${m.index + 1}, ${m.sender}${m.time ? `, ${m.time}` : ''}` : ''; };
    add('changes', 'Changes during the conversation', inp.events.map(e => ({
      text: e.title,
      quote: e.from ? `“${e.from.quote}” → “${e.to.quote}”` : `“${e.to.quote}”`,
      source: e.from ? `${ref(e.from)}  →  ${ref(e.to)}` : ref(e.to),
      status: e.type === 'clash' ? 'unclear' as const : 'changed' as const,
    })));
  }

  const open: ExportLine[] = a.areas.filter(x => x.label === 'missing' || x.label === 'unclear').map(x => ({
    text: `${x.title}: to be confirmed`,
    quote: x.label === 'unclear' ? x.quote : null,
    source: x.label === 'unclear' && x.start !== null ? sourceOf({ start: x.start }) : 'Not stated by the client',
    status: x.label === 'unclear' ? 'unclear' : 'tbc',
  }));
  add('open', 'Open decisions', open);

  add('wording', 'Wording to clarify', a.findings.filter(f => f.kind === 'vague' && f.quote !== null).map(f => ({
    text: `Needs a concrete answer. ${f.suggestion ?? ''}`.trim(), quote: f.quote, source: sourceOf(f), status: 'unclear' as const,
  })));

  const answers = (inp.answers ?? []).filter(x => x.a.trim()).map((x, i) => ({ n: i + 1, question: x.q, answer: x.a }));

  // Anything the user typed over the generated brief is kept apart and labelled, because it is not the client's words.
  const notes: ExportLine[] = [];
  for (const s of inp.sections ?? []) {
    const edited = inp.edits?.[s.id];
    if (edited === undefined || s.id === 'request' || s.id === 'audit') continue;
    if (edited.trim() === s.lines.join('\n').trim()) continue;
    for (const t of edited.split('\n').map(x => x.replace(/^-\s*/, '').trim()).filter(Boolean))
      if (!s.lines.some(l => l.replace(/^-\s*/, '').trim() === t)) notes.push({ text: `${s.title}: ${t}`, quote: null, source: 'Added by you, not from the client', status: 'note' });
  }

  const quoted = a.findings.filter(f => f.label === 'confirmed' && f.quote !== null).length;
  return {
    title: 'Project brief', project: inp.project || 'Untitled project', prepared: stamp(inp.now ?? new Date()), mode: inp.mode,
    readiness: { score: a.readiness, band: a.band }, counts: a.counts, sections, answers, notes,
    audit: { quoted, assumptions: 0, tbc: open.length },
  };
}

/** Lines that claim something about the client must carry the client's words. */
export function ungroundedLines(doc: ExportDoc): ExportLine[] {
  return doc.sections.flatMap(s => s.lines).filter(l => (l.status === 'confirmed' || l.status === 'changed') && !l.quote);
}

export const STATUS_LABEL: Record<LineStatus, string> = { confirmed: 'Confirmed', changed: 'Changed', unclear: 'Unclear', tbc: 'To be confirmed', note: 'Your note' };
export const fileBase = (doc: ExportDoc) => `brief-${doc.project.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'project'}`;
