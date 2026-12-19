import { expect, it } from 'vitest';
import { analyze } from '../src/engine';
import { SAMPLES } from './samples';

it('benchmark: area labels against hand-labelled answers', () => {
  let ok = 0, total = 0;
  const fails: string[] = [];
  const per: Record<string, [number, number]> = {};
  for (const s of SAMPLES) {
    const a = analyze(s.text);
    for (const [id, want] of Object.entries(s.expect)) {
      const got = a.areas.find(x => x.id === id)!.label;
      total++; per[id] ??= [0, 0]; per[id][1]++;
      if (got === want) { ok++; per[id][0]++; } else fails.push(`${s.id} / ${id}: expected ${want}, got ${got}`);
    }
  }
  console.log(`\nBENCHMARK: ${ok}/${total} correct (${((ok / total) * 100).toFixed(1)}%) on ${SAMPLES.length} requests`);
  for (const [k, [a, b]] of Object.entries(per)) console.log(`  ${k.padEnd(13)} ${a}/${b}`);
  if (fails.length) console.log('FAILURES:\n  ' + fails.join('\n  '));
  expect(ok / total).toBeGreaterThanOrEqual(0.9);
});
