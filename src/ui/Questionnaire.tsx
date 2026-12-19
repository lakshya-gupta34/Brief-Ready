import { useEffect, useState } from 'react';
import type { Question } from '../engine';
import { answersMessage, buildForm, formLink, findAnswersCode, readAnswers, shareText } from '../questionnaire/form';
import type { AnswerPayload } from '../questionnaire/form';
import { copy } from './common';

const base = () => `${window.location.origin}${window.location.pathname}`;

/** Freelancer side: turn the chosen questions into one link the client opens on their phone. */
export function ShareBox({ questions, project, mode, clients, request, notify }: {
  questions: Question[]; project: string; mode: 'request' | 'thread'; clients?: string[]; request: string; notify: (m: string) => void;
}) {
  const [from, setFrom] = useState('');
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setLink(''); setNote(''); }, [questions.map(q => q.id).join('|'), from, project]);

  const create = async () => {
    setBusy(true);
    try {
      let withText = request.length <= 12000;
      let l = await formLink(base(), buildForm(questions, { project, from, mode, clients, request: withText ? request : undefined }));
      if (l.length > 7500 && withText) {
        withText = false;
        l = await formLink(base(), buildForm(questions, { project, from, mode, clients }));
        setNote('The link is kept short by leaving out the original text. When the client answers, you will be asked to paste it again.');
      } else setNote('');
      setLink(l);
    } finally { setBusy(false); }
  };
  const text = link ? shareText(buildForm(questions, { project, from, mode }), link) : '';
  return (
    <div className="box">
      <h4>Send the questions as a questionnaire</h4>
      <p className="muted small">One link. The client answers on their phone with taps and short answers, and sends the result back. The questions are inside the link, so nothing is stored on a server.</p>
      <div className="row" style={{ marginTop: 10 }}>
        <div className="field" style={{ flex: '1 1 200px' }}><span>Your name (shown to the client)</span><input type="text" value={from} onChange={e => setFrom(e.target.value)} placeholder="Optional" maxLength={40} /></div>
        <button className="btn" style={{ alignSelf: 'flex-end' }} disabled={!questions.length || busy} onClick={create}>{busy ? 'Creating…' : 'Create link'}</button>
      </div>
      {!questions.length && <p className="muted small" style={{ marginTop: 8 }}>Tick at least one question above.</p>}
      {link && <div className="stack" style={{ marginTop: 12 }}>
        <div className="linkbox" aria-label="Questionnaire link">{link}</div>
        {note && <p className="muted small">{note}</p>}
        <div className="row">
          <button className="btn sm" onClick={() => copy(link).then(() => notify('Link copied'))}>Copy link</button>
          <a className="btn ghost sm" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
          <a className="btn ghost sm" href={`mailto:?subject=${encodeURIComponent(`Quick questions about ${project || 'your project'}`)}&body=${encodeURIComponent(text)}`}>Send by email</a>
        </div>
      </div>}
    </div>
  );
}

/** Freelancer side: paste what the client sent back. If it carries an answers link, the answers are loaded as structured data. */
export function ReceiveBox({ received, onReceive, onClear, reply, onReply, hint }: {
  received: AnswerPayload | null; onReceive: (p: AnswerPayload) => void; onClear: () => void; reply: string; onReply: (s: string) => void; hint: string;
}) {
  const [err, setErr] = useState('');
  const change = async (v: string) => {
    setErr('');
    const code = findAnswersCode(v);
    if (!code) return onReply(v);
    try { onReceive(await readAnswers(code)); onReply(''); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not read the answers.'); onReply(v); }
  };
  return (
    <div className="box rt">
      <h4>Client replied? Paste it here</h4>
      <p className="muted small">{hint}</p>
      {received ? (
        <div className="received">
          <p className="small"><b>{received.answers.filter(a => a.a.trim()).length} of {received.answers.length}</b> questions answered{received.answered ? ` on ${received.answered}` : ''}.</p>
          <ul>{received.answers.filter(a => a.a.trim()).map((a, i) => <li key={a.id}><span className="muted">{i + 1}. {a.q}</span><br />{a.a}</li>)}</ul>
          <button className="btn ghost sm" onClick={onClear}>Remove these answers</button>
        </div>
      ) : (
        <textarea rows={4} value={reply} onChange={e => change(e.target.value)} placeholder="Paste the client's message, or the message that contains their answers link…" />
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}

export { answersMessage };
