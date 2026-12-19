import type { Analysis, AreaResult } from './types';

export interface RoundTrip {
  resolved: AreaResult[]; improved: AreaResult[]; open: AreaResult[]; total: number; delta: number;
}

export function compare(before: Analysis, after: Analysis): RoundTrip {
  const pre = before.areas.filter(a => a.label === 'missing' || a.label === 'unclear');
  const resolved: AreaResult[] = [], improved: AreaResult[] = [], open: AreaResult[] = [];
  for (const b of pre) {
    const a = after.areas.find(x => x.id === b.id)!;
    if (a.label === 'confirmed') resolved.push(a);
    else if (a.label === 'unclear' && b.label === 'missing') improved.push(a);
    else if (a.label === 'na') resolved.push(a);
    else open.push(a);
  }
  return { resolved, improved, open, total: pre.length, delta: after.readiness - before.readiness };
}
