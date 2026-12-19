import type { AreaId, MlHint } from '../engine/types';
import { explain, predict } from './model';
import type { ClauseModel } from './model';

const CLAUSE = /(?:[^.!?\n;\u0964]|\.(?=\d))+/g;

/** Finds the single word that most pushes a sentence towards "vague", by removing each word in turn. */
function triggerWord(m: ClauseModel, clause: string, j: number): { s: number; e: number } {
  const base = predict(m, clause)[j];
  let best = { drop: 0.05, s: 0, e: clause.length };
  for (const w of clause.matchAll(/\S+/g)) {
    const bare = w[0].replace(/^[^\w\u0900-\u0963\u0966-\u097f₹$]+|[^\w\u0900-\u0963\u0966-\u097f]+$/g, '');
    if (!bare) continue;
    const s = w.index! + w[0].indexOf(bare), e = s + bare.length;
    const drop = base - predict(m, clause.slice(0, s) + clause.slice(e))[j];
    if (drop > best.drop) best = { drop, s, e };
  }
  return best;
}

export function mlHints(m: ClauseModel, text: string): MlHint[] {
  const out: MlHint[] = [];
  for (const c of text.matchAll(CLAUSE)) {
    const clause = c[0].trim();
    if (clause.length < 4) continue;
    const start = c.index! + (c[0].length - c[0].trimStart().length);
    const p = predict(m, clause);
    m.labels.forEach((l, j) => {
      const lo = m.lo?.[j] ?? Math.max(0.15, m.thresholds[j] - 0.25);
      if (p[j] < lo) return;
      const why = explain(m, clause, j);
      if (p[j] < m.thresholds[j]) {
        // Between the "not sure" floor and the decision threshold: report it as undecided, never as a finding.
        out.push({ areaId: l as AreaId | 'vague', start, end: start + clause.length, quote: clause, prob: p[j], why, cs: start, ce: start + clause.length, unsure: true });
        return;
      }
      if (l === 'vague') {
        const w = triggerWord(m, clause, j);
        out.push({ areaId: 'vague', start: start + w.s, end: start + w.e, quote: clause.slice(w.s, w.e), prob: p[j], why, cs: start, ce: start + clause.length });
      } else out.push({ areaId: l as AreaId, start, end: start + clause.length, quote: clause, prob: p[j], why, cs: start, ce: start + clause.length });
    });
  }
  return out;
}
