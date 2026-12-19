import type { Analysis, BriefSection, ChecklistItem, Finding } from './types';
import { cap } from './util';

const TBC = 'To be confirmed';

export function buildBrief(a: Analysis): BriefSection[] {
  const conf = (k: string) => a.findings.filter(f => f.kind === k && f.label === 'confirmed');
  const line = (f: Finding) => `- ${f.title.replace(/^(?:Capability|Client|Builder|Date|Technology|Platform|Language|Requirement|Size|Page|Budget|Responsive): /, m => m)}  (client wrote: “${f.quote}”)${f.origin === 'reply' ? ' [from reply]' : ''}`;
  const lines = (k: string) => { const l = conf(k).map(line); return l.length ? l : [`- ${TBC}`]; };
  const cons = a.findings.filter(f => f.kind === 'constraint');
  const open = a.areas.filter(x => x.label !== 'na' && x.label !== 'confirmed')
    .map(x => `- ${x.title}: ${TBC}${x.label === 'unclear' && x.quote ? `  (client wrote: “${x.quote}”)` : ''}`);
  const wording = a.findings.filter(f => f.kind === 'vague')
    .map(f => `- “${f.quote}” needs a concrete answer. ${f.suggestion ?? ''}`.trim());
  const assumptions = 0;
  return [
    { id: 'request', title: 'Original request (verbatim)', lines: a.originalText.split('\n').map(l => `> ${l}`) },
    { id: 'deliverables', title: 'Deliverables', lines: lines('deliverable') },
    { id: 'features', title: 'Features', lines: lines('feature') },
    { id: 'constraints', title: 'Constraints and requirements', lines: cons.length ? cons.map(line) : [`- ${TBC}`] },
    { id: 'timeline', title: 'Timeline', lines: lines('date') },
    { id: 'responsibilities', title: 'Responsibilities', lines: lines('responsibility') },
    { id: 'open', title: 'Open decisions', lines: open.length ? open : ['- None: every decision area is covered.'] },
    { id: 'wording', title: 'Wording to clarify', lines: wording.length ? wording : ['- None found.'] },
    { id: 'audit', title: 'Assumption audit', lines: [`- Quoted statements used: ${a.findings.filter(f => f.label === 'confirmed').length}`, `- Assumptions made by this tool: ${assumptions}`, `- Items left as ${TBC}: ${open.length}`] },
  ];
}

export function buildChecklist(a: Analysis): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  for (const f of a.findings) {
    if (f.label !== 'confirmed') continue;
    if (f.kind === 'deliverable') items.push({ id: f.id, text: `Deliver: ${cap(f.quote!)}`, status: 'confirmed', quote: f.quote! });
    else if (f.kind === 'feature') items.push({ id: f.id, text: `Build: ${f.title}`, status: 'confirmed', quote: f.quote! });
    else if (f.kind === 'date') items.push({ id: f.id, text: `Meet date: ${f.quote}`, status: 'confirmed', quote: f.quote! });
    else if (f.kind === 'constraint' && f.tag !== 'page') items.push({ id: f.id, text: `Respect: ${f.title}`, status: 'confirmed', quote: f.quote! });
  }
  for (const x of a.areas) if (x.label !== 'na' && x.label !== 'confirmed') items.push({ id: `tbc-${x.id}`, text: `Confirm with client: ${x.title}`, status: 'tbc' });
  return items;
}

export function toMarkdown(sections: { title: string; text: string }[]): string {
  return `# Project brief (draft)\n\n_Prepared with BriefReady. Only details the client actually wrote are stated as facts; everything else says “${TBC}”._\n\n` +
    sections.map(s => `## ${s.title}\n\n${s.text}`).join('\n\n') + '\n';
}
