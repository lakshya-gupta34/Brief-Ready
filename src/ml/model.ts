import { vectorize } from './featurize';

export interface ClauseModel {
  version: number; labels: string[]; thresholds: number[]; lo?: number[];
  vocab: Record<string, number>; idf: number[]; intercept: number[]; weights: Record<string, number>[];
  inv?: string[];
}

export function parseModel(json: unknown): ClauseModel {
  const m = json as ClauseModel;
  if (!m || !Array.isArray(m.labels) || !m.vocab || !Array.isArray(m.weights)) throw new Error('Invalid model file');
  if (!Array.isArray(m.lo)) m.lo = m.thresholds.map(t => Math.max(0.15, t - 0.25));
  return m;
}

let cached: Promise<ClauseModel> | null = null;
export function loadModel(url = '/model/clause-model.json'): Promise<ClauseModel> {
  cached ??= fetch(url).then(r => { if (!r.ok) throw new Error('Model file not found'); return r.json(); }).then(parseModel).catch(e => { cached = null; throw e; });
  return cached;
}

/** Probability for every label (independent sigmoids, one per label). */
export function predict(m: ClauseModel, text: string): number[] {
  const v = vectorize(text, m.vocab, m.idf);
  return m.labels.map((_, j) => {
    let z = m.intercept[j];
    const w = m.weights[j];
    for (const [i, x] of v) { const wi = w[i]; if (wi) z += wi * x; }
    return 1 / (1 + Math.exp(-z));
  });
}

/** The words and word pairs that pushed this label up the most. */
export function explain(m: ClauseModel, text: string, j: number, k = 3): string[] {
  if (!m.inv) { m.inv = []; for (const [f, i] of Object.entries(m.vocab)) m.inv[i] = f; }
  const v = vectorize(text, m.vocab, m.idf);
  const out: [string, number][] = [];
  for (const [i, x] of v) {
    const f = m.inv[i]; const w = m.weights[j][i];
    if (!w || w <= 0 || f.startsWith('c:') || f.startsWith('d:')) continue;
    const name = f.slice(2).replace(/_/g, ' ').replace(/\b0\b/g, 'a number');
    out.push([name, w * x]);
  }
  return out.sort((a, b) => b[1] - a[1]).slice(0, k).map(x => x[0]);
}
