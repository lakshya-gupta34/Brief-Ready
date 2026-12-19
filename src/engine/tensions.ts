import type { Finding, Tension } from './types';
import { matches } from './util';

export function detectTensions(text: string, f: Finding[]): Tension[] {
  const out: Tension[] = [];
  const feats = f.filter(x => x.kind === 'feature');
  const vague = (g: string) => f.find(x => x.kind === 'vague' && x.group === g);
  const q = (x?: Finding | null) => (x?.quote ? [x.quote] : []);
  const t = (id: string, title: string, note: string, quotes: string[], priority: 1 | 2) => out.push({ id, title, note, quotes, priority });

  const ease = vague('ease');
  if (ease && /simple|basic|minimal|lightweight/i.test(ease.quote || '') && feats.length >= 4)
    t('simple-vs-big', 'Called simple, but lists many features', `The request says “${ease.quote}” yet names ${feats.length} features. Which matters more?`, [ease.quote!, ...feats.slice(0, 2).map(x => x.quote!)], 1);

  const time = vague('time');
  const pages = f.find(x => x.tag === 'pages');
  const pageNum = pages ? parseInt(pages.quote!, 10) : 0;
  if (time && (feats.length >= 4 || pageNum >= 6 || f.some(x => x.title === 'Online payments')))
    t('rush-vs-scope', 'Urgent timeline with a large scope', `“${time.quote}” sits next to a big scope. Which one can give: the date or some of the features?`, [time.quote!], 1);

  const cost = vague('cost');
  const quality = f.find(x => x.kind === 'vague' && /premium|high[- ]quality|best|top|world|stunning/i.test(x.quote || ''));
  if (cost && quality)
    t('cheap-vs-premium', 'Low cost and high quality together', `“${cost.quote}” and “${quality.quote}” pull in opposite directions.`, [cost.quote!, quality.quote!], 1);

  const single = f.find(x => /single|one[- ]page/i.test(x.quote || '') && x.tag === 'pages');
  if (single && pageNum > 1) t('pages-conflict', 'Two different page counts', 'The request mentions both a single page and several pages.', q(single), 1);

  const explicit = f.filter(x => x.kind === 'date' && x.tag === 'explicit');
  const distinct = new Set(explicit.map(x => (x.quote || '').toLowerCase().replace(/^(?:by|before|until|till|on|from|after|due(?: on)?)\s+/, '')));
  if (distinct.size >= 2) t('two-dates', 'More than one date', `Several dates appear (${explicit.map(x => `“${x.quote}”`).join(', ')}). Which one is the final deadline?`, explicit.map(x => x.quote!), 1);

  if (matches(text, /\b(?:pay|payment)\s+(?:after|once|when)\b[^.;!?\n]{0,40}(?:result|happy|satisfied|see)/gi).length)
    t('pay-later', 'Payment depends on the result', 'Payment after “seeing the result” is risky without a definition of done.', [], 2);
  return out;
}
