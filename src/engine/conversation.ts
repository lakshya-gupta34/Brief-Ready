import type { Analysis, BriefSection, Finding, MlHint, Question, Span } from './types';
import { analyze } from './extract';
import { FEATURES } from './lexicon';
import { buildBrief } from './brief';
import { buildQuestions } from './questions';
import { ANSWERS_SENDER, parseThread } from './thread';
import type { Message, ParsedThread, SenderInfo, ThreadFormat } from './thread';

export type EventType = 'changed' | 'added' | 'removed' | 'clash';
export type Topic = 'budget' | 'deadline' | 'pages' | 'technology' | 'feature' | 'deliverable';

export interface Ref { quote: string; start: number; end: number; msg: number }
export interface ThreadEvent {
  id: string; type: EventType; topic: Topic; title: string; note: string;
  from: Ref | null; to: Ref; priority: 1 | 2; ask: string;
}
export type ItemState = 'new' | 'changed' | 'added' | 'removed' | 'superseded' | 'clash';
export interface TimelineItem { label: string; quote: string; start: number; end: number; state: ItemState }
export interface TimelineRow { message: Message; client: boolean; items: TimelineItem[] }

export interface ThreadResult {
  format: ThreadFormat;
  text: string;
  messages: Message[];
  senders: SenderInfo[];
  clients: string[];
  events: ThreadEvent[];
  timeline: TimelineRow[];
  analysis: Analysis;
  sections: BriefSection[];
  questions: Question[];
  /** Number of requests that appeared after the first client message. */
  scopeGrowth: number;
}

export interface ThreadOptions {
  /** Names of the senders who are the client. Guessed when omitted. */
  clients?: string[];
  /** Optional on-device model. Receives the client-only text and returns hints. */
  hints?: (text: string) => MlHint[];
}

// ---------- who is the client ----------

const ME = /^(?:you|me|myself|mujhe)$/i;
const BUILDER_CUE = /\b(?:i can (?:do|build|deliver|finish|start|share|make)|my (?:rate|charges?|fee|quote)|will (?:send|share) (?:you )?(?:the )?(?:draft|invoice|quote|link|update|estimate)|invoice|happy to help|noted|sure thing|no problem|will do|let me know if|our team will|i will (?:send|share|start|get back))\b/gi;

export function guessClients(parsed: ParsedThread): string[] {
  const names = parsed.senders.map(s => s.name);
  if (names.length <= 1) return names;
  const mine = names.filter(n => ME.test(n.trim()));
  const others = names.filter(n => !mine.includes(n));
  if (mine.length && others.length) return others;
  const score = new Map<string, number>();
  for (const n of names) {
    const own = parsed.messages.filter(m => m.sender === n).map(m => m.text).join('\n');
    const a = analyze(own);
    const asks = a.findings.filter(f => ['deliverable', 'feature', 'constraint', 'date', 'responsibility'].includes(f.kind) && f.label === 'confirmed').length;
    const cues = (own.match(BUILDER_CUE) || []).length;
    score.set(n, asks - 2 * cues + a.vagueCount * 0.5);
  }
  const best = Math.max(...score.values());
  if (names.length === 2) return [[...names].sort((x, y) => (score.get(y)! - score.get(x)!) || names.indexOf(x) - names.indexOf(y))[0]];
  const picked = names.filter(n => score.get(n)! >= Math.max(1, best * 0.5));
  return picked.length ? picked : [names[0]];
}

// ---------- reading one message ----------

const SENTENCE = /(?:[^.!?\n;\u0964]|\.(?=\d))+/g;
const REVISE = /\b(?:actually|instead|chang(?:e|ed|es|ing)|updat(?:e|ed|es)|revis(?:e|ed|ion)|new (?:deadline|budget|date|plan)|make it|mov(?:e|ed|ing) (?:it|the|up|to)|postpon\w*|prepon\w*|extend(?:ed)?|increas\w*|reduc\w*|rais(?:e|ed|ing)|lower(?:ed)?|correction|scrap(?:ped)?|forget (?:that|the|what)|sorry|wait|now|ab|badal\w*|badla|naya|nayi|dobara|badha\w*|kam kar\w*|pehle .{0,25} ab)\b|बदल|अब /i;
const NEG = /\b(?:no need(?: for| of)?|don[’']?t need|do not need|dont need|not (?:needed|required|necessary)|remov(?:e|ed|ing)|drop(?:ped|ping)?|skip(?:ped|ping)?|scrap(?:ped)?|cancel(?:led|ed)?|without|leave (?:it |this )?out|forget|exclud(?:e|ed|ing)|instead of|nahi\s+chahi[ye]e?|nahin\s+chahiye|mat\s+(?:banao|banana|lagao|dalo)|hata\s*(?:do|dena|de)|zaroorat\s+nahi|abhi\s+nahi|not now|later|phase\s*(?:2|two))\b|नहीं चाहिए|अभी नहीं|हटा/i;
const BUDGET_CUE = /\b(?:budget|bajet|pay|paying|payment|price|cost|charge|fee|spend|afford|worth|quote|rate|kharcha|paisa|paise|rupe\w*|rs\.?|inr|usd|de sakt\w+|denge|dunga|denge|bill|amount|total|raashi)\b|₹|\$|€|£|बजट|रुपये/i;
const BUDGET_SKIP = /\b(?:advance|deposit|token|instal+ment|milestone|per month|monthly|\/month|hosting|domain|extra for|add-?on|maintenance|salary)\b/i;
const DEADLINE_CUE = /\b(?:deadline|deliver\w*|ready|launch\w*|live|finish\w*|complet\w*|done|need(?:ed)? (?:it|this)|have it|due|go(?:ing)? live|hand ?over|release|khatam|chahiye|chahie|tak|by|before|until|till|within|in)\b|तक|चाहिए/i;
const DEADLINE_SKIP = /\b(?:content|photos?|images?|logo|text|copy|feedback|meeting|call|review|advance|payment|pay|invoice|brief|sample|draft|demo|assets?|materials?)\b/i;
const MONEY_SYMBOL = /(?:₹|\brs\.?|\binr|\$|\busd|€|£)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|crore|cr|million|m|thousand|hazaar|hazar|hajar)?\b/gi;
const MONEY_UNIT = /\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|crore|cr|rupees|rupaye|rupay|dollars|thousand|hazaar|hazar|hajar)\b|\d[\d,]*\s?(?:हज़ार|हजार|लाख)/gi;
const MONEY_BARE = /(?<=\b(?:budget|pay|paying|price|cost|fee|make it|raise it to|increase it to|reduce it to|now|instead|upto|up to|to)\s+(?:(?:is|of|around|about|approx\.?|roughly|only|just)\s+)*)\d[\d,]{3,}\b/gi;
const UNIT: Record<string, number> = { k: 1e3, thousand: 1e3, hazaar: 1e3, hazar: 1e3, hajar: 1e3, 'हज़ार': 1e3, 'हजार': 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, 'लाख': 1e5, crore: 1e7, cr: 1e7, million: 1e6, m: 1e6 };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WORDNUM: Record<string, number> = { one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };

export function parseMoney(q: string): { amount: number; cur: string } | null {
  const m = /(₹|rs\.?|inr|\$|usd|€|£)?\s?(\d[\d,]*(?:\.\d+)?)\s?([a-z\u0900-\u097f]+)?/i.exec(q);
  if (!m) return null;
  let amount = parseFloat(m[2].replace(/,/g, ''));
  if (!isFinite(amount)) return null;
  const unit = m[3] ? UNIT[m[3].toLowerCase()] ?? UNIT[m[3]] : undefined;
  if (unit) amount *= unit;
  const sym = (m[1] || '').toLowerCase();
  const cur = sym === '$' || sym === 'usd' ? 'USD' : sym === '€' ? 'EUR' : sym === '£' ? 'GBP' : 'INR';
  return { amount, cur };
}

export function dateKey(q: string): string {
  const s = q.toLowerCase().replace(/^(?:by|before|until|till|on|from|after|due(?: on)?)\s+/, '').trim();
  const a = /(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3})[a-z]*\.?(?:,?\s+(\d{4}))?/.exec(s);
  const b = /([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/.exec(s);
  const pick = (mon: string, day: string, yr?: string) => { const i = MONTHS.indexOf(mon); return i >= 0 ? `${parseInt(day, 10)}/${i + 1}${yr ? '/' + yr : ''}` : null; };
  if (a) { const k = pick(a[2], a[1], a[3]); if (k) return k; }
  if (b) { const k = pick(b[1], b[2], b[3]); if (k) return k; }
  return s.replace(/\s+/g, ' ');
}
const sameDate = (x: string, y: string) => x === y || x.split('/').slice(0, 2).join('/') === y.split('/').slice(0, 2).join('/') && (x.split('/').length < 3 || y.split('/').length < 3);

interface Sentence { text: string; start: number; end: number }
function sentences(text: string, offset: number): Sentence[] {
  const out: Sentence[] = [];
  for (const m of text.matchAll(SENTENCE)) {
    if (!m[0].trim()) continue;
    const lead = m[0].length - m[0].trimStart().length;
    out.push({ text: m[0].trim(), start: offset + m.index! + lead, end: offset + m.index! + lead + m[0].trim().length });
  }
  return out;
}

interface Mention { topic: Topic; key: string; label: string; start: number; end: number; quote: string; msg: number; neg: boolean; value: number | string | null; cur?: string; cue: boolean }

function mentionsOf(m: Message, full: string): Mention[] {
  const out: Mention[] = [];
  const a = analyze(m.text);
  const sents = sentences(m.text, m.start);
  const sentenceAt = (pos: number) => sents.find(s => pos >= s.start && pos < s.end);
  const mk = (topic: Topic, key: string, label: string, s: number, e: number, neg: boolean, value: number | string | null, cur?: string): Mention => {
    const sen = sentenceAt(s);
    const cue = REVISE.test(sen?.text ?? '') || (REVISE.test(m.text) && sents.length <= 2);
    return { topic, key, label, start: s, end: e, quote: full.slice(s, e), msg: m.index, neg, value, cur, cue };
  };

  // deliverables
  for (const f of a.findings) if (f.kind === 'deliverable' && f.start !== null)
    out.push(mk('deliverable', f.quote!.toLowerCase().split(/\s+/).pop()!.replace(/s$/, ''), `Deliverable: ${f.quote}`, f.start + m.start, f.end! + m.start, false, null));

  // features, sentence by sentence so "no need for a blog" is read as a removal
  for (const s of sents) {
    const neg = NEG.test(s.text);
    for (const [name, re] of FEATURES) {
      const hit = new RegExp(re.source, 'i').exec(s.text);
      if (!hit) continue;
      const st = s.start + hit.index;
      out.push(mk('feature', name, name, st, st + hit[0].length, neg, null));
    }
  }

  // money
  const seen: [number, number][] = [];
  for (const re of [MONEY_SYMBOL, MONEY_UNIT, MONEY_BARE]) {
    for (const hit of m.text.matchAll(new RegExp(re.source, re.flags))) {
      const st = m.start + hit.index!, en = st + hit[0].length;
      if (seen.some(([x, y]) => st < y && x < en)) continue;
      const sen = sentenceAt(st);
      const around = sen?.text ?? m.text;
      if (BUDGET_SKIP.test(around)) continue;
      if (!BUDGET_CUE.test(around) && !REVISE.test(around)) continue;
      const v = parseMoney(hit[0]);
      if (!v) continue;
      seen.push([st, en]);
      out.push(mk('budget', 'budget', `Budget: ${hit[0]}`, st, en, false, v.amount, v.cur));
    }
  }

  // dates that describe the delivery date (not the date for sending photos, a meeting, etc.)
  for (const f of a.findings) {
    if (f.kind !== 'date' || f.start === null) continue;
    const st = f.start + m.start;
    const sen = sentenceAt(st);
    const around = sen?.text ?? m.text;
    if (DEADLINE_SKIP.test(around) && !/deadline|launch|live|deliver/i.test(around)) continue;
    if (!DEADLINE_CUE.test(around) && !/deadline/i.test(around)) continue;
    out.push(mk('deadline', 'deadline', `Deadline: ${f.quote}`, st, f.end! + m.start, false, dateKey(f.quote!)));
  }

  // page count
  for (const f of a.findings) {
    if (f.tag !== 'pages' || f.start === null) continue;
    const w = /^(\d+|[a-z]+)/i.exec(f.quote!);
    const n = /single|one[- ]page/i.test(f.quote!) ? 1 : w ? (/^\d+$/.test(w[1]) ? parseInt(w[1], 10) : WORDNUM[w[1].toLowerCase()]) : undefined;
    if (n) out.push(mk('pages', 'pages', `Size: ${f.quote}`, f.start + m.start, f.end! + m.start, false, n));
  }

  // technology
  for (const f of a.findings) {
    if (f.tag !== 'tech' || f.start === null) continue;
    const before = m.text.slice(Math.max(0, f.start - 32), f.start);
    const neg = /(?:instead of|rather than|replac(?:e|ing)|not|no|without|nahi|don[’']?t (?:use|want)|(?:switch|mov(?:e|ing)|chang(?:e|ing))\s+from)\s+(?:\w+\s+){0,2}$/i.test(before);
    out.push(mk('technology', f.quote!.toLowerCase(), `Technology: ${f.quote}`, f.start + m.start, f.end! + m.start, neg, null));
  }
  // a word that is both a feature and a deliverable ("blog") is counted once, as the feature
  return out.filter(x => x.topic !== 'deliverable' || !out.some(y => y.topic === 'feature' && y.start <= x.start && y.end >= x.end));
}

// ---------- comparing messages over time ----------

const refOf = (x: Mention): Ref => ({ quote: x.quote, start: x.start, end: x.end, msg: x.msg });
const who = (msgs: Message[], i: number) => `message ${i + 1} (${msgs[i].sender})`;

function detectEvents(mentions: Mention[], msgs: Message[]): { events: ThreadEvent[]; blank: Span[]; added: number } {
  const events: ThreadEvent[] = [];
  const blank: Span[] = [];
  let n = 0;
  const push = (type: EventType, topic: Topic, title: string, note: string, from: Mention | null, to: Mention, priority: 1 | 2, ask: string) =>
    events.push({ id: `ev-${n++}`, type, topic, title, note, from: from ? refOf(from) : null, to: refOf(to), priority, ask });
  const span = (x: Mention) => blank.push({ start: x.start, end: x.end, quote: x.quote });
  const by = (t: Topic) => mentions.filter(x => x.topic === t && !x.neg).sort((a, b) => a.start - b.start);

  // budget, deadline and page count: a different value in a later message
  const valueTopics: [Topic, string, (x: Mention) => string, (a: Mention, b: Mention) => boolean][] = [
    ['budget', 'Budget', x => `“${x.quote}”`, (a, b) => a.value !== b.value || a.cur !== b.cur],
    ['deadline', 'Deadline', x => `“${x.quote}”`, (a, b) => !sameDate(String(a.value), String(b.value))],
    ['pages', 'Page count', x => `“${x.quote}”`, (a, b) => a.value !== b.value],
  ];
  for (const [topic, name, show, differs] of valueTopics) {
    const list = by(topic);
    let prev: Mention | null = null;
    for (const cur of list) {
      if (prev && prev.msg !== cur.msg && differs(prev, cur)) {
        if (cur.cue) {
          push('changed', topic, `${name} changed`, `${name} was ${show(prev)} in ${who(msgs, prev.msg)} and is now ${show(cur)} in ${who(msgs, cur.msg)}. The brief uses the newer value.`, prev, cur, 2,
            `Please confirm the ${name.toLowerCase()} is now ${show(cur)} (earlier you wrote ${show(prev)}).`);
          span(prev);
        } else {
          push('clash', topic, `${name}: two different values`, `${show(prev)} in ${who(msgs, prev.msg)} and ${show(cur)} in ${who(msgs, cur.msg)}, and the client did not say one replaces the other. Both stay in the brief until it is settled.`, prev, cur, 1,
            `You mentioned ${show(prev)} and later ${show(cur)} for the ${name.toLowerCase()}. Which one is correct?`);
        }
      }
      prev = cur;
    }
  }

  // anything the client says they do not want must not appear as a request in the brief
  for (const x of mentions) if (x.neg && x.topic !== 'deliverable') span(x);

  // technology: switching from one stack to another
  const tech = by('technology');
  const current = new Set<string>();
  const byMsg = new Map<number, Mention[]>();
  for (const t of mentions.filter(x => x.topic === 'technology')) byMsg.set(t.msg, [...(byMsg.get(t.msg) ?? []), t]);
  for (const [msg, list] of [...byMsg.entries()].sort((a, b) => a[0] - b[0])) {
    const wanted = list.filter(x => !x.neg);
    const dropped = list.filter(x => x.neg);
    const fresh = wanted.filter(x => !current.has(x.key));
    const oldOnes = [...current].filter(k => !wanted.some(x => x.key === k));
    if (!current.size && fresh.length && dropped.length) {
      push('changed', 'technology', 'Technology changed', `${who(msgs, msg)} asks for ${fresh[0].quote} and not ${dropped[0].quote}.`, dropped[0], fresh[0], 2,
        `You wrote ${fresh[0].quote} and not ${dropped[0].quote}. Should we use only ${fresh[0].quote}?`);
    } else if (fresh.length && oldOnes.length && (fresh[0].cue || dropped.length)) {
      const was = tech.filter(x => x.key === oldOnes[0] && x.msg < msg).pop();
      if (was) {
        push('changed', 'technology', 'Technology changed', `${was.quote} was asked for in ${who(msgs, was.msg)}; ${who(msgs, msg)} asks for ${fresh[0].quote}.`, was, fresh[0], 2,
          `You first asked for ${was.quote}, now ${fresh[0].quote}. Should we use only ${fresh[0].quote}?`);
        span(was);
        oldOnes.forEach(k => current.delete(k));
      }
    }
    wanted.forEach(x => current.add(x.key));
  }

  // features and deliverables: added later, dropped, or dropped and asked for again
  const firstMsg = Math.min(...mentions.filter(x => x.topic !== 'budget').map(x => x.msg), Infinity);
  let added = 0;
  for (const topic of ['feature', 'deliverable'] as Topic[]) {
    const keys = [...new Set(mentions.filter(x => x.topic === topic).map(x => x.key))];
    for (const key of keys) {
      const all = mentions.filter(x => x.topic === topic && x.key === key).sort((a, b) => a.start - b.start);
      let asked: Mention | null = null;
      let dropped: Mention | null = null;
      for (const x of all) {
        if (x.neg) {
          if (asked && asked.msg < x.msg) {
            push('removed', topic, `${x.label.replace(/^Deliverable: /, '')} dropped`, `Asked for in ${who(msgs, asked.msg)} and dropped in ${who(msgs, x.msg)}. It is removed from the brief and listed under “not included”.`, asked, x, 2,
              `You first asked for ${asked.quote} and later said to drop it. Please confirm it is out of this version.`);
            for (const e of all.filter(y => !y.neg && y.msg <= x.msg)) span(e);
            span(x);
            asked = null;
          }
          dropped = x;
        } else {
          if (dropped && dropped.msg < x.msg) {
            push('clash', topic, `${x.label.replace(/^Deliverable: /, '')} dropped, then asked for again`, `Dropped in ${who(msgs, dropped.msg)}, requested again in ${who(msgs, x.msg)}.`, dropped, x, 1,
              `You said to drop ${dropped.quote} and later asked for ${x.quote} again. Is it in or out?`);
            dropped = null;
          } else if (!asked && !dropped && firstMsg !== Infinity && x.msg > firstMsg) {
            push('added', topic, `New request: ${x.label.replace(/^Deliverable: /, '')}`, `First mentioned in ${who(msgs, x.msg)}, after the original request. This adds to the scope.`, null, x, 2,
              `${x.label.replace(/^Deliverable: /, '')} is new since your first message. Does the deadline and budget still hold with it?`);
            added++;
          }
          asked ??= x;
        }
      }
    }
  }
  return { events: events.sort((a, b) => a.to.start - b.to.start), blank, added };
}

// ---------- putting it together ----------

function mask(text: string, msgs: Message[], clients: string[]): string {
  const keep = new Set(clients);
  // one array slot per UTF-16 code unit, so positions stay aligned with the original string
  const arr = new Array<string>(text.length).fill(' ');
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') arr[i] = '\n';
  for (const m of msgs) {
    if (!keep.has(m.sender)) continue;
    let pos = m.start;
    for (const line of text.slice(m.start, m.end).split('\n')) {
      if (!/^\s*>/.test(line)) for (let i = 0; i < line.length; i++) arr[pos + i] = line[i];
      pos += line.length + 1;
    }
  }
  return arr.join('');
}

function blankOut(text: string, spans: Span[]): string {
  const arr = text.split('');
  for (const s of spans) for (let i = s.start; i < s.end; i++) if (arr[i] !== '\n') arr[i] = ' ';
  return arr.join('');
}

export function describeMessage(m: Message): string {
  return `Message ${m.index + 1}, ${m.sender}${m.time ? `, ${m.time}` : ''}`;
}

export function analyzeThread(text: string, opts: ThreadOptions = {}): ThreadResult {
  const parsed = parseThread(text);
  const clients = opts.clients?.length ? opts.clients.filter(c => parsed.senders.some(s => s.name === c)) : [];
  const chosen = clients.length ? clients : guessClients(parsed);
  const clientMsgs = parsed.messages.filter(m => chosen.includes(m.sender));

  const mentions = clientMsgs.flatMap(m => mentionsOf(m, text));
  const { events, blank, added } = detectEvents(mentions, parsed.messages);

  // The analysis runs on a same-length copy of the thread where only the client's current requests are visible.
  const visible = blankOut(mask(text, parsed.messages, chosen), blank);
  const hints = opts.hints ? opts.hints(visible) : [];
  const base = analyze(visible, null, hints);
  const analysis: Analysis = { ...base, text, originalText: text, wordCount: (text.match(/\S+/g) || []).length };

  // timeline of what the client asked, message by message
  const stateOf = (x: Mention): ItemState => {
    const ev = events.find(e => (e.from && e.from.start === x.start) || e.to.start === x.start);
    if (!ev) return x.neg ? 'removed' : 'new';
    if (ev.from && ev.from.start === x.start) return ev.type === 'clash' ? 'clash' : 'superseded';
    return ev.type === 'removed' ? 'removed' : ev.type === 'added' ? 'added' : ev.type === 'clash' ? 'clash' : 'changed';
  };
  const timeline: TimelineRow[] = parsed.messages.map(m => ({
    message: m,
    client: chosen.includes(m.sender),
    items: mentions.filter(x => x.msg === m.index).sort((a, b) => a.start - b.start).map(x => ({
      label: x.neg ? `Not wanted: ${x.label.replace(/^Deliverable: /, '')}` : x.label, quote: x.quote, start: x.start, end: x.end, state: stateOf(x),
    })),
  }));

  const sections = threadSections(analysis, events, parsed.messages);
  const questions = [...threadQuestions(events), ...buildQuestions(analysis)]
    .filter((q, i, all) => all.findIndex(o => o.text === q.text) === i)
    .sort((x, y) => x.priority - y.priority);

  return { format: parsed.format, text, messages: parsed.messages, senders: parsed.senders, clients: chosen, events, timeline, analysis, sections, questions, scopeGrowth: added };
}

function threadSections(a: Analysis, events: ThreadEvent[], msgs: Message[]): BriefSection[] {
  const base = buildBrief(a).map(s => (s.id === 'request' ? { ...s, title: 'Conversation (verbatim)' } : s));
  const lines = events.length
    ? events.map(e => `- ${e.title}: ${e.from ? `“${e.from.quote}” (${who(msgs, e.from.msg)}) → ` : ''}“${e.to.quote}” (${who(msgs, e.to.msg)})${e.type === 'clash' ? '  [needs the client to decide]' : ''}`)
    : ['- No changes or conflicts found in this conversation.'];
  const out: BriefSection[] = [];
  for (const s of base) {
    out.push(s);
    if (s.id === 'responsibilities') out.push({ id: 'changes', title: 'Changes during the conversation', lines });
  }
  return out;
}

function threadQuestions(events: ThreadEvent[]): Question[] {
  return events.map(e => ({ id: `q-${e.id}`, priority: e.priority === 1 ? 1 : 2, text: e.ask, why: e.title }));
}

/** Every position an event refers to must hold exactly the quoted words. Used by the tests and the API. */
export function eventsAreGrounded(text: string, events: ThreadEvent[]): boolean {
  return events.every(e => [e.from, e.to].every(r => !r || text.slice(r.start, r.end) === r.quote));
}

export type { Finding };

/** Adds questionnaire answers to the end of a thread as one more message from the client, in the thread's own format. */
export function appendAnswers(text: string, answers: string, clients: string[]): { text: string; clients: string[] } {
  if (!answers.trim()) return { text, clients };
  const fmt = parseThread(text).format;
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  const stamp = `${two(d.getDate())}/${two(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
  const body = answers.trim();
  let out: string;
  if (fmt === 'whatsapp') out = `${text.replace(/\s+$/, '')}\n${stamp} - ${ANSWERS_SENDER}: ${body}`;
  else if (fmt === 'email') out = `${text.replace(/\s+$/, '')}\n\nFrom: ${ANSWERS_SENDER}\n\n${body}`;
  else if (fmt === 'chat') out = `${text.replace(/\s+$/, '')}\n${ANSWERS_SENDER}: ${body}`;
  else out = `${clients[0] ?? 'Client'}: ${text.replace(/\s+$/, '')}\n${ANSWERS_SENDER}: ${body}`;
  const base = fmt === 'plain' ? [clients[0] ?? 'Client'] : clients;
  return { text: out, clients: [...base, ANSWERS_SENDER] };
}
