import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine';
import { mlHints } from '../src/ml/hints';
import { parseModel, predict } from '../src/ml/model';
import { DEMO } from '../src/demo';
import { SAMPLES } from './samples';
import { HELDOUT } from './heldout';

const model = parseModel(JSON.parse(readFileSync('public/model/clause-model.json', 'utf8')));
const parity: { text: string; probs: number[] }[] = JSON.parse(readFileSync('ml/parity.json', 'utf8'));

describe('model parity with the Python training code', () => {
  for (const f of parity) {
    it(`same probabilities: ${f.text.slice(0, 40)}`, () => {
      const p = predict(model, f.text);
      p.forEach((x, i) => expect(Math.abs(x - f.probs[i])).toBeLessThan(1e-5));
    });
  }
});

describe('model hints are safe', () => {
  const texts = [...SAMPLES, ...HELDOUT].map(s => s.text).concat(DEMO.map(d => d.text), ['', '???', 'x'.repeat(3000)]);
  for (const t of texts) {
    it(`never creates Confirmed items and quotes are real: ${t.slice(0, 30)}`, () => {
      const hints = mlHints(model, t);
      for (const h of hints) expect(t.slice(h.start, h.end)).toBe(h.quote);
      const a = analyze(t, null, hints);
      for (const f of a.findings) {
        if (f.quote !== null) expect(t.slice(f.start!, f.end!)).toBe(f.quote);
        if (f.source === 'model') expect(f.label).not.toBe('confirmed');
      }
      for (const ar of a.areas) if (ar.model) expect(ar.label).toBe('unclear');
    });
  }
});

describe('model adds value on wording the rules do not know', () => {
  it('raises a Hinglish deadline from Missing to Unclear', () => {
    const t = 'Mujhe ek website chahiye. Kal tak chahiye.';
    expect(analyze(t).areas.find(a => a.id === 'deadline')!.label).toBe('missing');
    const a = analyze(t, null, mlHints(model, t));
    const d = a.areas.find(x => x.id === 'deadline')!;
    expect(d.label).toBe('unclear');
    expect(d.model?.prob).toBeGreaterThan(0.4);
  });
  it('flags subjective wording outside the word list', () => {
    const t = 'Build a website. We want it to feel trustworthy.'; // not in the word list, and not a training template
    const a = analyze(t, null, mlHints(model, t));
    expect(analyze(t).findings.some(f => f.kind === 'vague')).toBe(false);
    expect(a.findings.some(f => f.source === 'model' && f.kind === 'vague')).toBe(true);
  });
});
