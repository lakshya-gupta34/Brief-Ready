import type { AreaId, Question } from '../engine/types';
import { decodePayload, encodePayload } from './codec';

export type FieldType = 'text' | 'choice' | 'multi' | 'date';
export interface FormQuestion { id: string; text: string; why: string; area?: AreaId; priority: 1 | 2 | 3; type: FieldType; options?: string[]; placeholder?: string }
export interface FormPayload {
  v: 1; kind: 'form'; project: string; from: string; created: string;
  mode: 'request' | 'thread'; clients?: string[];
  /** The text the questions are about. It is the client's own message, so showing it back to them is fine. */
  request?: string;
  questions: FormQuestion[];
}
export interface Answer { id: string; q: string; a: string }
export interface AnswerPayload {
  v: 1; kind: 'answers'; project: string; created: string; answered: string;
  mode: 'request' | 'thread'; clients?: string[]; request?: string; answers: Answer[];
}

const CONTENT = ['I will provide the text, images and logo.', 'I will provide the images and logo. Please write the text.', 'Please take care of the text, images and logo.'];
const HOSTING = ['I already have a domain and hosting.', 'Please arrange the domain and hosting for me.', 'I am not sure, please suggest options.'];
const REVISIONS = ['One round of revisions is enough.', 'Two rounds of revisions, please.', 'Three rounds of revisions, please.', 'Unlimited revisions until I approve.'];
const PLATFORM = ['Android', 'iOS (iPhone)', 'Desktop browsers', 'Tablets', 'Mobile browsers (mobile friendly)'];

/** Picks an input that suits the question, so the client taps instead of typing where that is possible. */
export function fieldFor(q: Question): Pick<FormQuestion, 'type' | 'options' | 'placeholder'> {
  switch (q.areaId) {
    case 'deadline': return { type: 'date' };
    case 'content': return { type: 'choice', options: CONTENT };
    case 'hosting': return { type: 'choice', options: HOSTING };
    case 'revisions': return { type: 'choice', options: REVISIONS };
    case 'platform': return { type: 'multi', options: PLATFORM };
    case 'budget': return { type: 'text', placeholder: 'For example: ₹40,000 in total, half in advance' };
    case 'pages': return { type: 'text', placeholder: 'For example: 5 pages: Home, About, Services, Gallery, Contact' };
    case 'features': return { type: 'text', placeholder: 'List the must-haves, one per line' };
    case 'done': return { type: 'text', placeholder: 'For example: I approve it after testing on my phone' };
    case 'design': return { type: 'text', placeholder: 'Colours, a brand guide, or 2–3 websites you like' };
    case 'audience': return { type: 'text', placeholder: 'Who will use it, and roughly how many people' };
    case 'integrations': return { type: 'text', placeholder: 'For example: Razorpay for payments, Google Maps' };
    case 'scope_out': return { type: 'text', placeholder: 'Anything you do not want in this version' };
    default: return { type: 'text' };
  }
}

export function buildForm(questions: Question[], meta: { project: string; from: string; mode: 'request' | 'thread'; clients?: string[]; request?: string }): FormPayload {
  return {
    v: 1, kind: 'form', project: meta.project || 'Your project', from: meta.from.trim(), created: new Date().toISOString().slice(0, 10),
    mode: meta.mode, clients: meta.clients, request: meta.request,
    questions: questions.map(q => ({ id: q.id, text: q.text, why: q.why, area: q.areaId, priority: q.priority, ...fieldFor(q) })),
  };
}

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${parseInt(m[3], 10)} ${MONTH[parseInt(m[2], 10) - 1]} ${m[1]}` : iso;
}

/** What the client said, as a sentence the review engine reads like any other reply. Empty when the question was skipped. */
export function sentenceFor(q: FormQuestion, raw: string | string[] | undefined): string {
  const v = Array.isArray(raw) ? raw.join(', ') : (raw ?? '').trim();
  if (!v) return '';
  if (q.type === 'date') return `It needs to be ready by ${formatDate(v)}.`;
  if (q.type === 'multi') return `It must work on ${v}.`;
  return /[.!?।]$/.test(v) ? v : v + '.';
}

export interface ReplyBuild { text: string; parts: { id: string; q: string; start: number; end: number }[] }
/** Joins the answers into the reply text. Only the client's own words go in: no question text, no labels. */
export function buildReply(answers: Answer[]): ReplyBuild {
  const parts: ReplyBuild['parts'] = [];
  let text = '';
  for (const a of answers) {
    if (!a.a.trim()) continue;
    if (text) text += '\n';
    parts.push({ id: a.id, q: a.q, start: text.length, end: text.length + a.a.length });
    text += a.a;
  }
  return { text, parts };
}

export async function formLink(base: string, p: FormPayload): Promise<string> { return `${base}#/form/${await encodePayload(p)}`; }
export async function answersLink(base: string, p: AnswerPayload): Promise<string> { return `${base}#/answers/${await encodePayload(p)}`; }

export async function readForm(code: string): Promise<FormPayload> {
  const p = await decodePayload<FormPayload>(code);
  if (!p || p.kind !== 'form' || !Array.isArray(p.questions)) throw new Error('This is not a questionnaire link.');
  return { ...p, questions: p.questions.slice(0, 30).map(q => ({ ...q, text: String(q.text), why: String(q.why ?? ''), options: q.options?.map(String) })) };
}
export async function readAnswers(code: string): Promise<AnswerPayload> {
  const p = await decodePayload<AnswerPayload>(code);
  if (!p || p.kind !== 'answers' || !Array.isArray(p.answers)) throw new Error('This is not an answers link.');
  return { ...p, answers: p.answers.slice(0, 30).map(a => ({ id: String(a.id), q: String(a.q), a: String(a.a) })) };
}

/** Finds an answers link inside a pasted WhatsApp message or email. */
export function findAnswersCode(text: string): string | null {
  const m = /#\/answers\/([A-Za-z0-9_.-]+)/.exec(text);
  return m ? m[1] : null;
}

/** The message the client sends back: readable on its own, with the link that lets BriefReady load it. */
export function answersMessage(p: AnswerPayload, link: string): string {
  const lines = p.answers.filter(a => a.a.trim()).map((a, i) => `${i + 1}. ${a.q}\n   ${a.a}`);
  const skipped = p.answers.length - lines.length;
  return `My answers for ${p.project}\n\n${lines.join('\n\n')}${skipped ? `\n\n(${skipped} question${skipped === 1 ? '' : 's'} skipped for now)` : ''}\n\nOpen in BriefReady: ${link}`;
}

export function shareText(p: FormPayload, link: string): string {
  const who = p.from ? `Hi! This is ${p.from}. ` : 'Hi! ';
  return `${who}Before I start on ${p.project}, could you answer a few quick questions? It takes about two minutes and works on your phone:\n\n${link}`;
}
