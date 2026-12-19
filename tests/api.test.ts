import { describe, expect, it } from 'vitest';
import handler from '../api/conversation';
import { THREADS } from './threads';

function call(method: string, body: unknown) {
  return new Promise<{ status: number; json: any }>(resolve => {
    const res: any = { status(c: number) { this.code = c; return this; }, json(j: unknown) { resolve({ status: this.code ?? 200, json: j }); }, setHeader() {} };
    handler({ method, body, headers: { 'x-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}` } }, res);
  });
}

describe('POST /api/conversation', () => {
  it('returns the messages, changes and brief for a thread', async () => {
    const r = await call('POST', { text: THREADS[0].text });
    expect(r.status).toBe(200);
    expect(r.json.events.map((e: any) => e.topic)).toEqual(['budget']);
    expect(r.json.clients).toEqual(['Dr. Mehta']);
    expect(r.json.messages).toHaveLength(4);
    for (const m of r.json.messages) expect(THREADS[0].text.slice(m.start, m.end)).toBe(m.text);
    expect(r.json.brief.some((s: any) => s.id === 'changes')).toBe(true);
  });
  it('lets the caller say who the client is', async () => {
    const r = await call('POST', { text: THREADS[13].text, clients: ['You'] });
    expect(r.json.clients).toEqual(['You']);
  });
  it('rejects bad input', async () => {
    expect((await call('GET', {})).status).toBe(405);
    expect((await call('POST', { text: 'hi' })).status).toBe(400);
    expect((await call('POST', { text: 'x'.repeat(31_000) })).status).toBe(413);
    expect((await call('POST', 'not json')).status).toBe(400);
  });
  it('gives the same answer as the in-browser engine', async () => {
    for (const c of THREADS) {
      const r = await call('POST', { text: c.text });
      expect(r.json.events.map((e: any) => `${e.type}:${e.topic}`).sort()).toEqual(c.expect.map(e => `${e.type}:${e.topic}`).sort());
    }
  });
});
