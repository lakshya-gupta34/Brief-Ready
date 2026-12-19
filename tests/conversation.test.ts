import { describe, expect, it } from 'vitest';
import { analyzeThread, eventsAreGrounded, guessClients, parseThread } from '../src/engine';
import { THREADS } from './threads';

describe('thread parser', () => {
  it('reads WhatsApp exports with exact positions', () => {
    const t = '12/01/26, 10:02 am - Rahul: need a website\n12/01/26, 10:05 am - You: sure\nok great';
    const p = parseThread(t);
    expect(p.format).toBe('whatsapp');
    expect(p.messages.map(m => m.sender)).toEqual(['Rahul', 'You']);
    for (const m of p.messages) expect(t.slice(m.start, m.end)).toBe(m.text);
    expect(p.messages[1].text).toBe('sure\nok great');
  });
  it('reads email blocks and skips quoted lines', () => {
    const t = 'From: A <a@x.com>\nSubject: Hi\n\nNeed a logo.\n\nFrom: B <b@x.com>\nSubject: Re: Hi\n\nSure.\n> Need a logo.';
    const p = parseThread(t);
    expect(p.format).toBe('email');
    expect(p.messages).toHaveLength(2);
    const r = analyzeThread(t, { clients: ['A'] });
    expect(r.analysis.findings.some(f => f.quote?.toLowerCase() === 'logo')).toBe(true);
  });
  it('does not mistake a single request with labels for a chat', () => {
    const p = parseThread('Budget: 20k\nDeadline: 5 May\nFeatures: login, search');
    expect(p.format).toBe('plain');
    expect(p.messages).toHaveLength(1);
  });
  it('treats unstructured text as one message', () => {
    expect(parseThread('Build a modern website quickly.').messages).toHaveLength(1);
    expect(parseThread('').messages).toHaveLength(0);
  });
  it('guesses the client as the person who is not "You"', () => {
    expect(guessClients(parseThread(THREADS[0].text))).toEqual(['Dr. Mehta']);
  });
});

describe('15 labelled conversations', () => {
  let right = 0;
  for (const c of THREADS) {
    it(c.name, () => {
      const r = analyzeThread(c.text, { clients: c.clients });
      const got = r.events.map(e => `${e.type}:${e.topic}`).sort();
      const want = c.expect.map(e => `${e.type}:${e.topic}`).sort();
      expect(got).toEqual(want);
      expect(eventsAreGrounded(c.text, r.events)).toBe(true);
      right++;
    });
  }
  it('reports the score', () => { console.log(`\nTHREADS: ${right}/${THREADS.length} conversations match their labels`); });
});

describe('quote-or-nothing holds for conversations', () => {
  for (const c of THREADS) {
    it(`every quote is real and only the client's words are used: ${c.name}`, () => {
      const r = analyzeThread(c.text, { clients: c.clients });
      const clientRanges = r.messages.filter(m => r.clients.includes(m.sender));
      for (const f of r.analysis.findings) {
        if (f.quote === null) continue;
        expect(c.text.slice(f.start!, f.end!)).toBe(f.quote);
        if (f.label === 'confirmed') expect(clientRanges.some(m => f.start! >= m.start && f.end! <= m.end)).toBe(true);
      }
    });
  }
  it('the brief uses the latest budget and deadline', () => {
    const r = analyzeThread(THREADS[12].text);
    const brief = r.sections.map(s => s.lines.join('\n')).join('\n');
    expect(brief).toContain('₹50,000');
    expect(brief).toContain('20 March');
    expect(r.analysis.findings.filter(f => f.tag === 'budget' && f.label === 'confirmed')).toHaveLength(1);
  });
  it('turns changes into questions for the client', () => {
    const r = analyzeThread(THREADS[3].text);
    expect(r.questions.some(q => /Which one is correct/.test(q.text))).toBe(true);
  });
});
