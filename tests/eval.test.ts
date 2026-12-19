import { readFileSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { analyze } from '../src/engine';
import { mlHints } from '../src/ml/hints';
import { parseModel, predict } from '../src/ml/model';
import { SAMPLES } from './samples';
import { HELDOUT } from './heldout';

const model = parseModel(JSON.parse(readFileSync('public/model/clause-model.json', 'utf8')));
const testEn: { text: string; labels: string[] }[] = JSON.parse(readFileSync('ml/test_set.json', 'utf8'));
const testHi: { text: string; labels: string[] }[] = JSON.parse(readFileSync('ml/test_set_hi.json', 'utf8'));
let test = testEn;
const L = model.labels;

function rulesPred(text: string): Set<string> {
  const a = analyze(text);
  const s = new Set<string>();
  for (const ar of a.areas) if (ar.label === 'confirmed') s.add(ar.id);
  if (a.findings.some(f => f.kind === 'vague')) s.add('vague');
  return s;
}
function modelPred(text: string): Set<string> {
  const p = predict(model, text);
  return new Set(L.filter((_, j) => p[j] >= model.thresholds[j]));
}
function score(preds: Set<string>[]) {
  const per: Record<string, { p: number; r: number; f1: number; support: number }> = {};
  let TP = 0, FP = 0, FN = 0;
  for (const l of L) {
    let tp = 0, fp = 0, fn = 0, sup = 0;
    test.forEach((t, i) => { const y = t.labels.includes(l), p = preds[i].has(l); if (y) sup++; if (y && p) tp++; else if (!y && p) fp++; else if (y && !p) fn++; });
    const pr = tp / Math.max(1, tp + fp), rc = tp / Math.max(1, tp + fn);
    per[l] = { p: +pr.toFixed(3), r: +rc.toFixed(3), f1: +(2 * pr * rc / Math.max(1e-9, pr + rc)).toFixed(3), support: sup };
    TP += tp; FP += fp; FN += fn;
  }
  return { per, micro: +(2 * TP / Math.max(1, 2 * TP + FP + FN)).toFixed(3), macro: +(Object.values(per).reduce((a, b) => a + b.f1, 0) / L.length).toFixed(3) };
}

it('writes the evidence file: rules vs model vs hybrid', () => {
  const three = (set: typeof testEn) => {
    test = set;
    return {
      rules: score(set.map(t => rulesPred(t.text))),
      model: score(set.map(t => modelPred(t.text))),
      hybrid: score(set.map(t => new Set([...rulesPred(t.text), ...modelPred(t.text)]))),
    };
  };
  const hi = three(testHi);
  const { rules, model: mod, hybrid: hyb } = three(testEn);

  // Whole-request check: is each key area "addressed" (not Missing)? Uses the requests the rules were developed on.
  const areas = ['deliverable', 'pages', 'features', 'deadline', 'budget', 'content'];
  let n = 0, okR = 0, okH = 0, fa = 0, faH = 0;
  for (const s of [...SAMPLES, ...HELDOUT]) {
    const hints = mlHints(model, s.text);
    const r = analyze(s.text), h = analyze(s.text, null, hints);
    for (const id of areas) {
      const want = s.expect[id as keyof typeof s.expect];
      if (!want || want === 'na') continue;
      const truth = want !== 'missing';
      const pr = r.areas.find(a => a.id === id)!.label, ph = h.areas.find(a => a.id === id)!.label;
      n++; if ((pr !== 'missing') === truth) okR++; if ((ph !== 'missing') === truth) okH++;
      if (!truth && pr !== 'missing') fa++; if (!truth && ph !== 'missing') faH++;
    }
  }
  const out = {
    clause: { size: testEn.length, rules, model: mod, hybrid: hyb },
    hinglish: { size: testHi.length, ...hi },
    request: { checks: n, rulesCorrect: okR, hybridCorrect: okH, rulesFalseAlarms: fa, hybridFalseAlarms: faH },
  };
  writeFileSync('src/ml/eval.json', JSON.stringify(out, null, 1));
  console.log(`\nHINGLISH/HINDI micro-F1 on ${testHi.length} sentences  rules=${hi.rules.micro}  model=${hi.model.micro}  hybrid=${hi.hybrid.micro}`);
  console.log(`CLAUSE-LEVEL micro-F1 on ${testEn.length} hand-written clauses  rules=${rules.micro}  model=${mod.micro}  hybrid=${hyb.micro}`);
  console.log(`REQUEST-LEVEL "addressed?" ${okR}/${n} rules, ${okH}/${n} hybrid; false alarms ${fa} -> ${faH}`);
  for (const l of L) console.log(`  ${l.padEnd(13)} F1 rules ${rules.per[l].f1}  model ${mod.per[l].f1}  hybrid ${hyb.per[l].f1}  (n=${mod.per[l].support})`);
  expect(mod.micro).toBeGreaterThan(0.5);
});
