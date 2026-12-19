import { expect, it } from 'vitest';
import { analyze } from '../src/engine';
import { HELDOUT } from './heldout';

it('held-out requests: report accuracy and every miss', () => {
  let ok = 0, total = 0;
  const fails: string[] = [];
  for (const s of HELDOUT) {
    const a = analyze(s.text);
    for (const [id, want] of Object.entries(s.expect)) {
      const got = a.areas.find(x => x.id === id)!.label;
      total++;
      if (got === want) ok++; else fails.push(`${s.id} / ${id}: expected ${want}, got ${got}`);
    }
  }
  console.log(`\nHELD-OUT: ${ok}/${total} correct (${((ok / total) * 100).toFixed(1)}%) on ${HELDOUT.length} requests`);
  if (fails.length) console.log('MISSES:\n  ' + fails.join('\n  '));
  expect(ok / total).toBeGreaterThan(0.5);
});
