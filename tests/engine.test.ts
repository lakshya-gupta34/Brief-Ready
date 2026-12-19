import { describe, expect, it } from 'vitest';
import { analyze, buildBrief, buildChecklist, buildQuestions, compare, locateQuote, SEP, toMarkdown } from '../src/engine';
import { verifyAiItems } from '../src/ai/assist';
import { SAMPLES } from './samples';
import { DEMO } from '../src/demo';

const area = (t: string, id: string) => analyze(t).areas.find(a => a.id === id)!;

describe('trust invariants', () => {
  for (const s of [...SAMPLES.map(x => x.text), ...DEMO.map(x => x.text), '', '   ', '???', 'a'.repeat(5000)]) {
    it(`every quote is real text: ${s.slice(0, 30)}`, () => {
      const a = analyze(s);
      for (const f of a.findings) {
        if (f.quote !== null) expect(s.slice(f.start!, f.end!)).toBe(f.quote);
        if (f.label === 'confirmed') expect(f.quote).not.toBeNull();
      }
      for (const ar of a.areas) {
        if (ar.label === 'confirmed') expect(ar.quote).not.toBeNull();
        if (ar.quote !== null) expect(s.slice(ar.start!, ar.end!)).toBe(ar.quote);
      }
      expect(a.readiness).toBeGreaterThanOrEqual(0);
      expect(a.readiness).toBeLessThanOrEqual(100);
    });
  }
});

describe('the canonical example', () => {
  const a = analyze('Build a modern website quickly.');
  it('confirms only the website', () => {
    expect(a.findings.filter(f => f.kind === 'deliverable').map(f => f.quote)).toEqual(['website']);
    expect(a.findings.filter(f => f.kind === 'feature')).toHaveLength(0);
  });
  it('flags modern and quickly as vague', () => {
    expect(a.findings.filter(f => f.kind === 'vague').map(f => f.quote)).toEqual(['modern', 'quickly']);
  });
  it('leaves deadline unclear, pages missing', () => {
    expect(area('Build a modern website quickly.', 'deadline').label).toBe('unclear');
    expect(area('Build a modern website quickly.', 'pages').label).toBe('missing');
  });
  it('is not ready', () => expect(a.readiness).toBeLessThan(40));
});

describe('details are extracted', () => {
  const t = DEMO[1].text;
  const a = analyze(t);
  it('finds date, budget, responsibility and a reference', () => {
    expect(a.findings.find(f => f.kind === 'date')?.quote).toBe('by 20 January');
    expect(a.findings.find(f => f.tag === 'budget')?.quote).toBe('₹25,000');
    expect(a.findings.find(f => f.kind === 'responsibility')?.quote).toMatch(/send photos/);
    expect(a.findings.find(f => f.group === 'reference')?.quote).toBe('like Zomato');
  });
  it('asks for the payment provider only when none is named', () => {
    expect(area('We want a website with payments.', 'integrations').label).toBe('unclear');
    expect(area('We want a website with UPI payments.', 'integrations').label).toBe('confirmed');
  });
});

describe('tensions', () => {
  it('spots cheap vs premium and rush vs scope', () => {
    const a = analyze('Need a premium e-commerce website with payments, login, search and reviews, ASAP, cheap.');
    const ids = a.tensions.map(t => t.id);
    expect(ids).toContain('cheap-vs-premium');
    expect(ids).toContain('rush-vs-scope');
  });
  it('spots two dates', () => {
    expect(analyze('Need a website by 10 March, launch on 20 April.').tensions.map(t => t.id)).toContain('two-dates');
  });
});

describe('brief never invents', () => {
  const a = analyze('Build a modern website quickly.');
  const md = toMarkdown(buildBrief(a).map(s => ({ title: s.title, text: s.lines.join('\n') })));
  it('uses To be confirmed for unknowns', () => {
    expect(md).toContain('To be confirmed');
    expect(md).toContain('Assumptions made by this tool: 0');
    expect(buildBrief(a).find(s => s.id === 'features')!.lines).toEqual(['- To be confirmed']);
  });
  it('checklist has no unconfirmed claims', () => {
    for (const i of buildChecklist(a)) if (i.status === 'confirmed') expect(i.quote).toBeTruthy();
  });
  it('questions are ordered by priority', () => {
    const qs = buildQuestions(a);
    expect(qs.length).toBeGreaterThan(3);
    expect(qs.map(q => q.priority)).toEqual([...qs.map(q => q.priority)].sort());
    expect(qs[0].text).toMatch(/pages|features|deadline|delivered|date/i);
  });
});

describe('client reply round trip', () => {
  it('resolves areas answered in the reply', () => {
    const base = 'Build a modern website quickly.';
    const reply = 'Need it by 20 January. 5 pages. Budget ₹20,000. I will send the logo and photos.';
    const before = analyze(base);
    const after = analyze(base + SEP + reply, (base + SEP).length);
    const r = compare(before, after);
    const ids = r.resolved.map(x => x.id);
    expect(ids).toEqual(expect.arrayContaining(['deadline', 'pages', 'budget', 'content']));
    expect(r.delta).toBeGreaterThan(20);
    expect(after.findings.some(f => f.origin === 'reply')).toBe(true);
  });
});

describe('AI trust gate', () => {
  const text = 'Build a   modern website quickly. We will   send photos.';
  it('keeps real quotes, drops invented ones', () => {
    const r = verifyAiItems(text, [
      { kind: 'responsibility', label: 'confirmed', quote: 'we will send photos' },
      { kind: 'feature', label: 'confirmed', quote: 'with a shopping cart' },
      { kind: 'bogus', label: 'confirmed', quote: 'website' },
    ], []);
    expect(r.accepted).toHaveLength(1);
    expect(r.accepted[0].quote).toBe('We will   send photos');
    expect(r.rejected.map(x => x.reason)).toEqual(['Quote not found in the request', 'Unknown kind']);
  });
  it('locates quotes ignoring case and spacing', () => {
    expect(locateQuote(text, 'MODERN   website')?.quote).toBe('modern website');
    expect(locateQuote(text, 'nope')).toBeNull();
  });
});
