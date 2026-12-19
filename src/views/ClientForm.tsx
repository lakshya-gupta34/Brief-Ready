import { useEffect, useMemo, useState } from 'react';
import { answersLink, answersMessage, readForm, sentenceFor } from '../questionnaire/form';
import type { AnswerPayload, FormPayload, FormQuestion } from '../questionnaire/form';
import { copy } from '../ui/common';

type Val = string | string[];

/** The page the client sees. No sign-in, no account: it works from the link alone. */
export default function ClientForm({ code, form: preset }: { code?: string; form?: FormPayload }) {
  const [form, setForm] = useState<FormPayload | null>(preset ?? null);
  const [err, setErr] = useState('');
  const [vals, setVals] = useState<Record<string, Val>>({});
  const [other, setOther] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<{ message: string; link: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { if (code && !preset) readForm(code).then(setForm).catch(e => setErr(e instanceof Error ? e.message : 'This link could not be opened.')); }, [code, preset]);

  const answered = useMemo(() => form ? form.questions.filter(q => { const v = vals[q.id]; return Array.isArray(v) ? v.length : (v ?? '').trim(); }).length : 0, [form, vals]);

  if (err) return <div className="form-wrap"><div className="panel-box pad stack"><h2>This link cannot be opened</h2><p className="err" role="alert">{err}</p><p className="muted">Please ask the person who sent it for a new link.</p></div></div>;
  if (!form) return <div className="form-wrap"><p className="muted">Opening the questions…</p></div>;

  const set = (id: string, v: Val) => setVals(x => ({ ...x, [id]: v }));
  const valueOf = (q: FormQuestion): string | string[] => {
    const v = vals[q.id];
    if (q.type === 'choice' && v === '__other') return other[q.id] ?? '';
    return v ?? '';
  };

  const submit = async () => {
    setBusy(true);
    try {
      const answers = form.questions.map(q => ({ id: q.id, q: q.text, a: sentenceFor(q, valueOf(q)) }));
      const payload: AnswerPayload = {
        v: 1, kind: 'answers', project: form.project, created: form.created, answered: new Date().toISOString().slice(0, 10),
        mode: form.mode, clients: form.clients, request: form.request, answers,
      };
      const base = `${window.location.origin}${window.location.pathname}`;
      let link = await answersLink(base, payload);
      if (link.length > 7500 && payload.request) link = await answersLink(base, { ...payload, request: undefined });
      setSent({ link, message: answersMessage(payload, link) });
    } finally { setBusy(false); }
  };

  if (sent) {
    const to = form.from ? ` to ${form.from}` : '';
    return (
      <div className="form-wrap">
        <div className="panel-box pad stack">
          <h2>Thank you. One last step.</h2>
          <p>Your answers are ready. Send them back{to} with one of the buttons below. Nothing has been sent yet, and nothing is stored on a server.</p>
          <div className="row">
            <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(sent.message)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
            <a className="btn ghost" href={`mailto:?subject=${encodeURIComponent(`Answers: ${form.project}`)}&body=${encodeURIComponent(sent.message)}`}>Send by email</a>
            <button className="btn ghost" onClick={() => copy(sent.message).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); })}>{copied ? 'Copied' : 'Copy the message'}</button>
          </div>
          <details><summary className="small muted" style={{ cursor: 'pointer' }}>Preview what will be sent</summary><pre className="quote-box" style={{ marginTop: 8 }}>{sent.message.replace(/\s*Open in BriefReady:.*$/s, '')}</pre></details>
          <button className="link" onClick={() => setSent(null)}>Go back and change an answer</button>
        </div>
      </div>
    );
  }

  return (
    <div className="form-wrap">
      <div className="stack" style={{ marginBottom: 18 }}>
        <p className="muted small">{form.from ? `${form.from} has` : 'You have been sent'} a few quick questions about <b>{form.project}</b>.</p>
        <h1 style={{ fontSize: 24 }}>A few quick questions</h1>
        <p className="muted">Answer what you can. You can skip anything you are not sure about yet.</p>
        {form.request && <details><summary className="small muted" style={{ cursor: 'pointer' }}>Show what you wrote earlier</summary><div className="quote-box" style={{ marginTop: 8 }}>{form.request}</div></details>}
      </div>

      {form.questions.map((q, i) => (
        <div key={q.id} className="panel-box form-q">
          <h4>{i + 1}. {q.text}</h4>
          {q.why && <p className="why">{q.why}</p>}
          {q.type === 'text' && <textarea rows={2} aria-label={q.text} placeholder={q.placeholder} value={(vals[q.id] as string) ?? ''} onChange={e => set(q.id, e.target.value)} maxLength={600} />}
          {q.type === 'date' && <input type="date" aria-label={q.text} value={(vals[q.id] as string) ?? ''} onChange={e => set(q.id, e.target.value)} />}
          {q.type === 'choice' && <div role="radiogroup" aria-label={q.text}>
            {q.options!.map(o => <label key={o} className="opt"><input type="radio" name={q.id} checked={vals[q.id] === o} onChange={() => set(q.id, o)} />{o}</label>)}
            <label className="opt"><input type="radio" name={q.id} checked={vals[q.id] === '__other'} onChange={() => set(q.id, '__other')} />Something else</label>
            {vals[q.id] === '__other' && <textarea rows={2} aria-label="Your own answer" value={other[q.id] ?? ''} onChange={e => setOther(x => ({ ...x, [q.id]: e.target.value }))} maxLength={600} />}
          </div>}
          {q.type === 'multi' && <div role="group" aria-label={q.text}>
            {q.options!.map(o => { const cur = (vals[q.id] as string[]) ?? []; return <label key={o} className="opt"><input type="checkbox" checked={cur.includes(o)} onChange={e => set(q.id, e.target.checked ? [...cur, o] : cur.filter(x => x !== o))} />{o}</label>; })}
          </div>}
        </div>
      ))}

      <div className="row spread" style={{ marginTop: 8 }}>
        <span className="muted small">{answered} of {form.questions.length} answered</span>
        <button className="btn lg" disabled={busy || answered === 0} onClick={submit}>{busy ? 'Preparing…' : 'Review and send answers'}</button>
      </div>
    </div>
  );
}
