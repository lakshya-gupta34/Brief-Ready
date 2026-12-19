import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyze, analyzeThread, SEP } from '../src/engine';
import { buildExportDoc, ungroundedLines } from '../src/export/model';
import { makePdf, pdfSafe } from '../src/export/pdf';
import { makeDocx } from '../src/export/docx';
import { buildReply } from '../src/questionnaire/form';
import { THREADS } from './threads';
import { DEMO } from '../src/demo';

const font = async (f: string) => { const b = readFileSync(`public/fonts/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

describe('export document', () => {
  it('every confirmed or changed line carries the client quote and a source (single request)', () => {
    for (const d of DEMO) {
      const doc = buildExportDoc({ analysis: analyze(d.text), mode: 'request', project: d.name });
      expect(ungroundedLines(doc)).toEqual([]);
      for (const l of doc.sections.flatMap(s => s.lines)) if (l.status !== 'tbc') expect(l.source).not.toBe('');
    }
  });
  it('every line is grounded for all 15 conversations, and cites the message', () => {
    for (const c of THREADS) {
      const r = analyzeThread(c.text, { clients: c.clients });
      const doc = buildExportDoc({ analysis: r.analysis, mode: 'thread', project: c.name, messages: r.messages, events: r.events });
      expect(ungroundedLines(doc)).toEqual([]);
      for (const l of doc.sections.flatMap(s => s.lines)) if (l.quote && l.status === 'confirmed') expect(c.text).toContain(l.quote);
      if (r.events.length) expect(doc.sections.some(s => s.id === 'changes')).toBe(true);
    }
    const r = analyzeThread(THREADS[0].text);
    const doc = buildExportDoc({ analysis: r.analysis, mode: 'thread', project: 'x', messages: r.messages, events: r.events });
    expect(doc.sections.flatMap(s => s.lines).some(l => /^Message 4, Dr\. Mehta/.test(l.source))).toBe(true);
  });
  it('cites questionnaire answers by number', () => {
    const req = 'We need a website.';
    const reply = buildReply([{ id: 'a', q: 'Deadline?', a: 'It needs to be ready by 20 February 2027.' }, { id: 'b', q: 'Budget?', a: 'Budget is ₹40,000.' }]);
    const a = analyze(req + SEP + reply.text, req.length + SEP.length);
    const doc = buildExportDoc({ analysis: a, mode: 'request', project: 'x', replyParts: reply.parts, answers: [{ id: 'a', q: 'Deadline?', a: 'It needs to be ready by 20 February 2027.' }, { id: 'b', q: 'Budget?', a: 'Budget is ₹40,000.' }] });
    const sources = doc.sections.flatMap(s => s.lines).map(l => l.source);
    expect(sources).toContain('Questionnaire answer 1');
    expect(sources).toContain('Questionnaire answer 2');
    expect(doc.answers).toHaveLength(2);
  });
  it('keeps text typed by the user apart from the client quotes', () => {
    const a = analyze(DEMO[1].text);
    const sections = [{ id: 'features', title: 'Features', lines: ['- Gallery'] }];
    const doc = buildExportDoc({ analysis: a, mode: 'request', project: 'x', sections, edits: { features: '- Gallery\n- Loyalty points' } });
    expect(doc.notes).toHaveLength(1);
    expect(doc.notes[0].quote).toBeNull();
  });
});

describe('files', () => {
  const r = analyzeThread(THREADS[12].text);
  const doc = buildExportDoc({ analysis: r.analysis, mode: 'thread', project: 'Travel agency site, ₹ budget', messages: r.messages, events: r.events, answers: [{ id: 'q', q: 'Hosting?', a: 'I already have a domain and hosting.' }] });
  it('writes a real PDF', async () => {
    const bytes = await makePdf(doc, font);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(20_000);
  });
  it('writes a real Word file', async () => {
    const bytes = await makeDocx(doc);
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe('PK');
    expect(bytes.length).toBeGreaterThan(3_000);
  });
  it('does not print boxes for Hindi in the PDF', () => {
    expect(pdfSafe('budget ₹5 हज़ार hai')).toBe('budget ₹5 [Hindi text: see the Word version] hai');
  });
});
