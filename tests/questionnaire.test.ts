import { describe, expect, it } from 'vitest';
import { analyze, buildQuestions, SEP } from '../src/engine';
import { decodePayload, encodePayload } from '../src/questionnaire/codec';
import { answersLink, answersMessage, buildForm, buildReply, findAnswersCode, formLink, readAnswers, readForm, sentenceFor } from '../src/questionnaire/form';
import type { Answer, AnswerPayload } from '../src/questionnaire/form';

const REQUEST = 'Hi, we run a small bakery in Pune and want a simple website with online ordering. It needs to look premium.';

describe('questionnaire link', () => {
  it('round-trips any text, including Hindi and emoji', async () => {
    const v = { a: 'नमस्ते 🙂 ₹40,000', b: ['x'.repeat(3000)] };
    expect(await decodePayload(await encodePayload(v))).toEqual(v);
  });
  it('turns the open questions into a form with suitable inputs', async () => {
    const a = analyze(REQUEST);
    const form = buildForm(buildQuestions(a), { project: 'website', from: 'Lakshya', mode: 'request', request: REQUEST });
    expect(form.questions.length).toBeGreaterThan(4);
    expect(form.questions.find(q => q.area === 'deadline')?.type).toBe('date');
    expect(form.questions.find(q => q.area === 'content')?.options?.length).toBe(3);
    const link = await formLink('https://x.test/', form);
    expect(link.startsWith('https://x.test/#/form/')).toBe(true);
    expect(link.length).toBeLessThan(6000);
    const back = await readForm(link.split('#/form/')[1]);
    expect(back.questions).toEqual(form.questions);
    expect(back.request).toBe(REQUEST);
  });
  it('rejects damaged or foreign codes', async () => {
    await expect(readForm('z.AAAA')).rejects.toThrow();
    await expect(readForm('nonsense')).rejects.toThrow();
    await expect(readAnswers(await encodePayload({ kind: 'form' }))).rejects.toThrow();
  });
});

describe('answers update the brief', () => {
  const a0 = analyze(REQUEST);
  const form = buildForm(buildQuestions(a0), { project: 'website', from: '', mode: 'request', request: REQUEST });
  const pick = (area: string) => form.questions.find(q => q.area === area)!;
  const answers: Answer[] = [
    { q: pick("deadline"), v: "2027-02-20" },
    { q: pick('budget'), v: '₹40,000 in total, half in advance' },
    { q: pick('content'), v: 'I will provide the text, images and logo.' },
    { q: pick('hosting'), v: 'I already have a domain and hosting.' },
    { q: pick('platform'), v: ['Android', 'iOS (iPhone)'] as unknown as string },
    { q: pick('pages'), v: '' },
  ].map(x => ({ id: x.q.id, q: x.q.text, a: sentenceFor(x.q, x.v) }));

  it('builds a reply with the client words only', () => {
    const r = buildReply(answers);
    expect(r.text).toContain('20 February 2027');
    for (const q of form.questions) expect(r.text).not.toContain(q.text);
    expect(r.parts).toHaveLength(5);
    for (const p of r.parts) expect(r.text.slice(p.start, p.end)).toBe(answers.find(a => a.id === p.id)!.a);
  });
  it('resolves areas but leaves skipped questions open', () => {
    const reply = buildReply(answers).text;
    const after = analyze(REQUEST + SEP + reply, REQUEST.length + SEP.length);
    const label = (id: string) => after.areas.find(x => x.id === id)!.label;
    expect(label('deadline')).toBe('confirmed');
    expect(label('budget')).toBe('confirmed');
    expect(label('content')).toBe('confirmed');
    expect(label('hosting')).toBe('confirmed');
    expect(label('platform')).toBe('confirmed');
    expect(label('pages')).not.toBe('confirmed');
    expect(after.readiness).toBeGreaterThan(a0.readiness);
  });
  it('a "not sure" answer never confirms anything', () => {
    const r = analyze(REQUEST + SEP + 'I am not sure, please suggest options.', REQUEST.length + SEP.length);
    expect(r.areas.find(x => x.id === 'hosting')!.label).not.toBe('confirmed');
  });
  it('the answers message carries a link that loads the same answers', async () => {
    const p: AnswerPayload = { v: 1, kind: 'answers', project: 'website', created: '2026-12-18', answered: '2026-12-19', mode: 'request', request: REQUEST, answers };
    const link = await answersLink('https://x.test/', p);
    const msg = answersMessage(p, link);
    expect(msg).toContain('My answers for website');
    const code = findAnswersCode(msg)!;
    expect(code).toBeTruthy();
    expect((await readAnswers(code)).answers).toEqual(answers);
  });
});
