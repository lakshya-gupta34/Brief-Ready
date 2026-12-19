// Must stay identical to ml/featurize.py. tests/ml.test.ts checks parity against Python output.
const NUM = /[0-9]+(?:[.,][0-9]+)*/g;
const TOK = /[a-z\u0900-\u0963\u0966-\u097f]+|0|[₹$€£]/g;
const ALPHA = /^[a-z\u0900-\u0963\u0966-\u097f]+$/;

export const tokens = (text: string): string[] => text.toLowerCase().replace(NUM, '0').match(TOK) ?? [];

export function featureCounts(text: string): Map<string, number> {
  const t = tokens(text);
  const c = new Map<string, number>();
  const add = (k: string) => c.set(k, (c.get(k) ?? 0) + 1);
  t.forEach((w, i) => {
    add('w:' + w);
    if (i + 1 < t.length) add('b:' + w + '_' + t[i + 1]);
    if (ALPHA.test(w)) {
      const s = '<' + w + '>';
      for (let j = 0; j < s.length - 2; j++) add('c:' + s.slice(j, j + 3));
      for (let j = 0; j < s.length - 3; j++) add('d:' + s.slice(j, j + 4));
    }
  });
  return c;
}

export function vectorize(text: string, vocab: Record<string, number>, idf: number[]): Map<number, number> {
  const v = new Map<number, number>();
  for (const [k, n] of featureCounts(text)) {
    const i = vocab[k];
    if (i !== undefined) v.set(i, (1 + Math.log(n)) * idf[i]);
  }
  let norm = 0;
  for (const x of v.values()) norm += x * x;
  norm = Math.sqrt(norm);
  if (!norm) return new Map();
  for (const [i, x] of v) v.set(i, x / norm);
  return v;
}
