import type { Span } from './types';

export const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function matches(text: string, re: RegExp): Span[] {
  const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  const out: Span[] = [];
  for (const m of text.matchAll(r)) {
    if (!m[0].trim()) continue;
    out.push({ start: m.index!, end: m.index! + m[0].length, quote: m[0] });
  }
  return out;
}

export const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) =>
  a.start < b.end && b.start < a.end;

export function trimSpan(text: string, s: Span): Span {
  let { start, end } = s;
  while (start < end && /[\s,;:.\-–]/.test(text[start])) start++;
  while (end > start && /[\s,;:.\-–]/.test(text[end - 1])) end--;
  return { start, end, quote: text.slice(start, end) };
}

/** Finds a quote inside the text, ignoring case and whitespace differences. Returns null when it is not really there. */
export function locateQuote(text: string, quote: string): Span | null {
  const parts = quote.trim().split(/\s+/).filter(Boolean).map(esc);
  if (!parts.length) return null;
  const m = new RegExp(parts.join('\\s+'), 'i').exec(text);
  return m ? { start: m.index, end: m.index + m[0].length, quote: m[0] } : null;
}
