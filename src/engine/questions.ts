import type { Analysis, Question } from './types';

const SUPPRESS = new Set(['time', 'style', 'cost']); // these are asked through the deadline, design and budget questions

export function buildQuestions(a: Analysis): Question[] {
  const qs: Question[] = [];
  for (const ar of a.areas) {
    if (ar.label === 'na' || ar.label === 'confirmed') continue;
    qs.push({ id: `q-${ar.id}`, priority: ar.priority, text: ar.question, why: ar.whyItMatters, areaId: ar.id });
  }
  const seen = new Set<string>();
  let vagueQs = 0;
  for (const f of a.findings) {
    if (f.kind !== 'vague' || !f.ask || SUPPRESS.has(f.group || '')) continue;
    const key = (f.quote || '').toLowerCase();
    if (seen.has(key) || vagueQs >= 5) continue;
    seen.add(key);
    vagueQs++;
    const pr = f.group === 'quality' ? 3 : 2;
    qs.push({ id: `q-${f.id}`, priority: pr, text: f.ask, why: f.note });
  }
  for (const t of a.tensions) qs.push({ id: `q-${t.id}`, priority: t.priority, text: t.note, why: t.title });
  return qs.sort((x, y) => x.priority - y.priority);
}

export type Channel = 'whatsapp' | 'email';
export type Tone = 'friendly' | 'formal';

export function composeMessage(qs: Question[], channel: Channel, tone: Tone, project: string): string {
  const list = qs.map((q, i) => `${i + 1}. ${q.text}`).join('\n');
  if (!qs.length) return 'No questions selected.';
  if (channel === 'whatsapp')
    return tone === 'friendly'
      ? `Hi! Thanks for the details 🙂 Before I start, a few quick questions so we're on the same page:\n\n${list}\n\nOnce I have these, I'll confirm the plan and timeline.`
      : `Hello, thank you for your request. To avoid any misunderstanding, could you please confirm the following:\n\n${list}\n\nOnce confirmed, I will share the final brief for your approval.`;
  const subject = `Subject: Questions before we begin${project ? ` – ${project}` : ''}\n\n`;
  return tone === 'friendly'
    ? `${subject}Hi [Client name],\n\nThanks for sending this over. Before I start, I'd like to check a few things so we both expect the same result:\n\n${list}\n\nOnce I have your answers, I'll send a short brief for you to approve.\n\nThanks,\n[Your name]`
    : `${subject}Dear [Client name],\n\nThank you for your request. To avoid any misunderstanding, could you please confirm the following points:\n\n${list}\n\nOnce confirmed, I will share a final brief for your approval.\n\nKind regards,\n[Your name]`;
}
