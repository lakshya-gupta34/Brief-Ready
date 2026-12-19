// Splits a pasted chat or email thread into messages with exact character positions.
// Every position refers to the pasted text, so a quote can always be checked against it.

/** Sender name used for answers that came back through a questionnaire. */
export const ANSWERS_SENDER = 'Questionnaire';
export type ThreadFormat = 'whatsapp' | 'email' | 'chat' | 'plain';
export interface Message {
  id: string;
  index: number;
  sender: string;
  time: string | null;
  /** Position of the message body in the pasted text. */
  start: number;
  end: number;
  text: string;
}
export interface SenderInfo { name: string; messages: number; words: number }
export interface ParsedThread { format: ThreadFormat; messages: Message[]; senders: SenderInfo[] }

const WA = /^[\u200e\u200f]*\[?(\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}),?\s+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[AaPp]\.?[Mm]\.?)?)\]?\s*(?:[-–]\s*)?([^:\n]{1,40}?):\s?(.*)$/;
const NAMED = /^([A-Za-z\u0900-\u097f][\w\u0900-\u097f .'’()+-]{0,30}?):[ \t]+(\S.*)$/;
const NOT_NAMES = /^(?:budget|deadline|note|notes|subject|features?|pages?|date|from|to|cc|bcc|sent|re|fwd|reference|references|timeline|requirements?|scope|contact|phone|email|address|price|cost|platform|tech|stack|goal|goals|project|name|company|location|hosting|domain|content|design|audience|priority|status|summary|details?|question|answer|q|a|example|eg|ps|nb|important|warning|todo|step|option)$/i;
const FROM = /^From:\s*(.+?)\s*$/i;
const HEADER = /^(?:To|Cc|Bcc|Subject|Date|Sent|Reply-To):/i;
const MEDIA = /^<?(?:media omitted|attachment|image omitted|this message was deleted)>?$/i;

interface Line { text: string; start: number; end: number }
function lines(text: string): Line[] {
  const out: Line[] = [];
  let pos = 0;
  for (const part of text.split('\n')) {
    out.push({ text: part.replace(/\r$/, ''), start: pos, end: pos + part.replace(/\r$/, '').length });
    pos += part.length + 1;
  }
  return out;
}

function cleanName(raw: string): string {
  return raw.replace(/<[^>]*>/g, '').replace(/^["'\s]+|["'\s]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Unknown';
}

function build(text: string, raw: { sender: string; time: string | null; start: number; end: number }[]): Message[] {
  const msgs: Message[] = [];
  for (const m of raw) {
    // trim trailing blank space so a message ends where its last word ends
    let end = m.end;
    while (end > m.start && /\s/.test(text[end - 1])) end--;
    if (end <= m.start) continue;
    const body = text.slice(m.start, end);
    if (MEDIA.test(body.trim())) continue;
    msgs.push({ id: `m${msgs.length}`, index: msgs.length, sender: m.sender, time: m.time, start: m.start, end, text: body });
  }
  return msgs;
}

function summarise(messages: Message[]): SenderInfo[] {
  const map = new Map<string, SenderInfo>();
  for (const m of messages) {
    const s = map.get(m.sender) ?? { name: m.sender, messages: 0, words: 0 };
    s.messages++; s.words += (m.text.match(/\S+/g) || []).length;
    map.set(m.sender, s);
  }
  return [...map.values()];
}

export function parseThread(text: string): ParsedThread {
  const ls = lines(text);

  // 1. WhatsApp export lines: "12/01/26, 10:32 am - Name: message" or "[12/01/2026, 10:32:15] Name: message"
  const wa: { i: number; m: RegExpExecArray }[] = [];
  ls.forEach((l, i) => { const m = WA.exec(l.text); if (m) wa.push({ i, m }); });
  if (wa.length >= 2) {
    const raw: { sender: string; time: string | null; start: number; end: number }[] = [];
    wa.forEach(({ i, m }, k) => {
      const nextI = k + 1 < wa.length ? wa[k + 1].i : ls.length;
      const bodyStart = ls[i].start + (ls[i].text.length - m[4].length);
      const last = ls[nextI - 1];
      raw.push({ sender: cleanName(m[3]), time: `${m[1]} ${m[2]}`, start: bodyStart, end: last.end });
    });
    const messages = build(text, raw);
    if (messages.length) return { format: 'whatsapp', messages, senders: summarise(messages) };
  }

  // 2. Email blocks starting with "From:"
  const from: number[] = [];
  ls.forEach((l, i) => { if (FROM.test(l.text)) from.push(i); });
  if (from.length >= 2 || (from.length === 1 && ls.some(l => /^Subject:/i.test(l.text)))) {
    const raw: { sender: string; time: string | null; start: number; end: number }[] = [];
    from.forEach((i, k) => {
      const stop = k + 1 < from.length ? from[k + 1] : ls.length;
      let time: string | null = null;
      let j = i + 1;
      while (j < stop && (HEADER.test(ls[j].text) || /^\s+\S/.test(ls[j].text) && j > i + 1 && HEADER.test(ls[j - 1].text))) {
        const d = /^(?:Date|Sent):\s*(.+)$/i.exec(ls[j].text); if (d) time = d[1].trim();
        j++;
      }
      while (j < stop && !ls[j].text.trim()) j++;
      if (j >= stop) return;
      raw.push({ sender: cleanName(FROM.exec(ls[i].text)![1]), time, start: ls[j].start, end: ls[stop - 1].end });
    });
    const messages = build(text, raw);
    if (messages.length) return { format: 'email', messages, senders: summarise(messages) };
  }

  // 3. Plain "Name: message" lines, accepted only when at least two different people clearly take turns
  const named: { i: number; name: string }[] = [];
  ls.forEach((l, i) => { const m = NAMED.exec(l.text); if (m && !NOT_NAMES.test(m[1].trim()) && !/^https?$/i.test(m[1])) named.push({ i, name: cleanName(m[1]) }); });
  const distinct = new Set(named.map(n => n.name.toLowerCase()));
  if ((named.length >= 3 || named.some(n => n.name === ANSWERS_SENDER)) && distinct.size >= 2 && distinct.size <= 6) {
    const raw: { sender: string; time: string | null; start: number; end: number }[] = [];
    named.forEach(({ i, name }, k) => {
      const nextI = k + 1 < named.length ? named[k + 1].i : ls.length;
      const m = NAMED.exec(ls[i].text)!;
      raw.push({ sender: name, time: null, start: ls[i].start + (ls[i].text.length - m[2].length), end: ls[nextI - 1].end });
    });
    const messages = build(text, raw);
    if (messages.length >= 2) return { format: 'chat', messages, senders: summarise(messages) };
  }

  // 4. Nothing recognisable: the whole text is one message from the client
  const body = text.replace(/\s+$/, '');
  const start = text.length - text.trimStart().length;
  const messages = body.trim() ? [{ id: 'm0', index: 0, sender: 'Client', time: null, start, end: body.length, text: body.slice(start) }] : [];
  return { format: 'plain', messages, senders: summarise(messages) };
}
