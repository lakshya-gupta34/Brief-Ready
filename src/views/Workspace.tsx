import { useEffect, useMemo, useState } from 'react';
import { analyze, analyzeThread, appendAnswers, buildBrief, buildChecklist, buildQuestions, compare, composeMessage, guessClients, parseThread, SEP, toMarkdown } from '../engine';
import type { Analysis, Channel, Finding, Label, Tone } from '../engine';
import { fetchAi, verifyAiItems } from '../ai/assist';
import { mlHints } from '../ml/hints';
import { useModel } from '../ml/useModel';
import { buildExportDoc } from '../export/model';
import { buildReply } from '../questionnaire/form';
import type { AnswerPayload } from '../questionnaire/form';
import { Evidence } from '../ui/Evidence';
import { ReceiveBox, ShareBox } from '../ui/Questionnaire';
import { ExportButtons, FindingCard, Highlighted, LABEL, PRI, Summary, copy, download } from '../ui/common';

type Tab = 'review' | 'changes' | 'timeline' | 'decisions' | 'brief' | 'checklist' | 'questions' | 'evidence';
const NAMES: Record<Tab, string> = { review: 'Review', changes: 'Changes', timeline: 'Timeline', decisions: 'Decisions', brief: 'Brief', checklist: 'Checklist', questions: 'Questions', evidence: 'Evidence' };
const EVENT_LABEL = { changed: 'Changed', added: 'Added', removed: 'Dropped', clash: 'Conflict' } as const;

export interface WorkspaceProps {
  text: string;
  mode?: 'request' | 'thread';
  onEdit?: () => void;
  initialReply?: string;
  initialAnswers?: AnswerPayload | null;
}

export default function Workspace({ text, mode = 'request', onEdit, initialReply = '', initialAnswers = null }: WorkspaceProps) {
  const thread = mode === 'thread';
  const tabs: Tab[] = thread ? ['review', 'changes', 'timeline', 'decisions', 'brief', 'checklist', 'questions', 'evidence'] : ['review', 'decisions', 'brief', 'checklist', 'questions', 'evidence'];
  const [tab, setTab] = useState<Tab>(initialAnswers ? 'questions' : 'review');
  const [active, setActive] = useState<string | null>(null);
  const [filter, setFilter] = useState<Label | 'all'>('all');
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [off, setOff] = useState<Record<string, boolean>>({});
  const [channel, setChannel] = useState<Channel>('whatsapp');
  const [tone, setTone] = useState<Tone>('friendly');
  const [toast, setToast] = useState('');
  const [ai, setAi] = useState<{ items: Finding[]; msg: string; busy: boolean }>({ items: [], msg: '', busy: false });
  const [reply, setReply] = useState(initialReply);
  const [received, setReceived] = useState<AnswerPayload | null>(initialAnswers);
  const [clientPick, setClientPick] = useState<string[] | null>(null);
  const [projectName, setProjectName] = useState('');
  const m = useModel();

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 1800); return () => clearTimeout(t); }, [toast]);
  const notify = (s: string) => setToast(s);

  // ----- the answers that came back (questionnaire) or the pasted reply -----
  const built = useMemo(() => (received ? buildReply(received.answers) : null), [received]);
  const replyText = (built ? built.text : reply).trim();

  // ----- single request -----
  const full = replyText ? text + SEP + replyText : text;
  const replyStart = replyText ? text.length + SEP.length : null;
  const hintsAll = useMemo(() => (!thread && m.active ? mlHints(m.active, full) : []), [thread, m.active, full]);
  const hintsBase = useMemo(() => (!thread && m.active ? mlHints(m.active, text) : []), [thread, m.active, text]);
  const base = useMemo(() => (thread ? null : analyze(text, null, hintsBase)), [thread, text, hintsBase]);
  const raw = useMemo(() => (thread ? null : analyze(full, replyStart, hintsAll)), [thread, full, replyStart, hintsAll]);
  const trip = useMemo(() => (!thread && replyText && base && raw ? compare(base, raw) : null), [thread, replyText, base, raw]);

  // ----- conversation -----
  const parsed = useMemo(() => (thread ? parseThread(text) : null), [thread, text]);
  const clients = useMemo(() => clientPick ?? (parsed ? guessClients(parsed) : []), [clientPick, parsed]);
  const aug = useMemo(() => (thread ? appendAnswers(text, replyText, clients) : { text, clients }), [thread, text, replyText, clients]);
  const model = m.active;
  const tr = useMemo(() => (thread ? analyzeThread(aug.text, { clients: aug.clients, hints: model ? t => mlHints(model, t) : undefined }) : null), [thread, aug, model]);

  const a: Analysis = useMemo(() => {
    const b = thread ? tr!.analysis : raw!;
    return ai.items.length ? { ...b, findings: [...b.findings, ...ai.items] } : b;
  }, [thread, tr, raw, ai.items]);
  const sections = useMemo(() => (thread ? tr!.sections : buildBrief(a)), [thread, tr, a]);
  const checklist = useMemo(() => buildChecklist(a), [a]);
  const questions = useMemo(() => (thread ? tr!.questions : buildQuestions(a)), [thread, tr, a]);
  const chosen = questions.filter(q => !off[q.id]);
  const detected = a.findings.find(f => f.kind === 'deliverable')?.quote ?? '';
  const project = projectName.trim() || detected;
  const message = composeMessage(chosen, channel, tone, project);
  const value = (id: string, lines: string[]) => edits[id] ?? lines.join('\n');
  const markdown = toMarkdown(sections.map(s => ({ title: s.title, text: value(s.id, s.lines) })));

  const pick = (f: Finding) => {
    setActive(f.id);
    document.querySelector(`mark[data-id="${f.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    document.querySelector(`[data-card="${f.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const runAi = async () => {
    setAi(s => ({ ...s, busy: true, msg: '' }));
    try {
      const items = await fetchAi(full);
      const res = verifyAiItems(full, items, raw!.findings, replyStart);
      setAi({ items: res.accepted, busy: false, msg: `${res.accepted.length} AI suggestion(s) kept after the quote check, ${res.rejected.length} rejected.` });
    } catch (e) { setAi({ items: [], busy: false, msg: e instanceof Error ? e.message : 'AI assist failed.' }); }
  };
  const exportDoc = () => buildExportDoc({
    analysis: a, mode, project, messages: tr?.messages, events: tr?.events, answers: received?.answers,
    replyParts: !thread ? built?.parts : undefined, sections, edits,
  });

  const list = a.findings.filter(f => filter === 'all' || f.label === filter);
  const done = checklist.filter(i => i.status === 'confirmed' && checks[i.id]).length;
  const doable = checklist.filter(i => i.status === 'confirmed').length;

  const leftBody = thread && tr ? (
    <>
      {tr.format === 'plain' && <p className="notice">No sender names were found, so the whole text is read as one message from the client. Paste a WhatsApp export or an email thread to follow changes over time.</p>}
      {parsed && parsed.senders.length > 1 && <div className="field" style={{ marginBottom: 10 }}><span>Who is the client? Click to switch.</span><div className="senders">
        {parsed.senders.map(s => { const on = tr.clients.includes(s.name); return <button key={s.name} className={on ? 'on' : ''} aria-pressed={on} onClick={() => setClientPick(on ? clients.filter(c => c !== s.name) : [...clients, s.name])}>{s.name}{on ? ' · client' : ''}</button>; })}
      </div></div>}
      {tr.messages.map(msg => {
        const isClient = tr.clients.includes(msg.sender);
        return (
          <div key={msg.id} className={`msg${isClient ? '' : ' other'}`}>
            <div className="msg-h"><b>{msg.sender}</b><span>#{msg.index + 1}{msg.time ? ` · ${msg.time}` : ''}</span></div>
            {isClient ? <Highlighted text={msg.text} offset={msg.start} findings={a.findings} activeId={active} onPick={pick} /> : <p className="orig-text">{msg.text}</p>}
          </div>
        );
      })}
    </>
  ) : (
    <>
      <Highlighted text={text} offset={0} findings={a.findings} activeId={active} onPick={pick} />
      {replyText && <><div className="reply-div">{received ? 'Questionnaire answers' : 'Client reply'}</div><Highlighted text={replyText} offset={replyStart!} findings={a.findings} activeId={active} onPick={pick} /></>}
    </>
  );

  return (
    <div className="ws">
      <Summary a={a} extra={thread && tr ? `${tr.events.length} change${tr.events.length === 1 ? '' : 's'} in the conversation` : undefined} />
      <div className="toolbar">
        {onEdit && <button className="btn ghost sm" onClick={onEdit}>{thread ? 'Edit conversation' : 'Edit request'}</button>}
        {!thread && <button className="btn ghost sm" onClick={runAi} disabled={ai.busy}>{ai.busy ? 'Asking AI…' : 'AI assist (optional)'}</button>}
        <label className="switch" title="A small model trained for this project, running in your browser"><input type="checkbox" checked={m.enabled} disabled={!m.model} onChange={e => m.setEnabled(e.target.checked)} /> On-device model {m.model ? (m.enabled ? 'on' : 'off') : m.failed ? 'unavailable' : 'loading…'}</label>
        <span className="row" style={{ marginLeft: 'auto' }}><ExportButtons build={exportDoc} notify={notify} /></span>
      </div>
      {ai.msg && <p className="notice" role="status">{ai.msg}</p>}

      <div className="cols">
        <aside className="panel-box left">
          <header><h3>{thread ? 'Conversation' : 'Original request'}</h3></header>
          <div className="body">
            {leftBody}
            <div className="legend"><span><i className="dot d-confirmed" />Confirmed</span><span><i className="dot d-unclear" />Unclear</span><span>Missing items have no quote, so nothing is highlighted.</span></div>
          </div>
        </aside>

        <main className="panel-box right">
          <div className="tabs" role="tablist">
            {tabs.map(id => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{NAMES[id]}{id === 'changes' && tr ? <span className="count">{tr.events.length}</span> : null}</button>)}
          </div>

          {tab === 'review' && <div className="panel" role="tabpanel">
            {a.tensions.map(t => (
              <article key={t.id} className="event ev-clash tension"><h4>{t.title}</h4><p>{t.note}</p>{t.quotes.length > 0 && <p className="muted small">{t.quotes.map(q => `“${q}”`).join('  ·  ')}</p>}</article>
            ))}
            {a.unsure.length > 0 && <div className="unsure">
              <h4>Not sure, please read these yourself</h4>
              <p className="small muted">The on-device model could not decide on these sentences. It has not changed anything because of them.</p>
              <ul>{a.unsure.map(u => <li key={`${u.start}-${u.areaId}`}>“{u.quote}” <span>· maybe {u.title.toLowerCase()} ({Math.round(u.prob * 100)}% sure)</span></li>)}</ul>
            </div>}
            <div className="filters">
              {(['all', 'confirmed', 'unclear', 'missing'] as const).map(l => <button key={l} aria-pressed={filter === l} className={filter === l ? 'on' : ''} onClick={() => setFilter(l)}>{l === 'all' ? `All (${a.findings.length})` : `${LABEL[l]} (${a.counts[l]})`}</button>)}
            </div>
            {list.length === 0 && <p className="muted">Nothing in this group.</p>}
            {list.map(f => <FindingCard key={f.id} f={f} active={f.id === active} onPick={pick} />)}
          </div>}

          {tab === 'changes' && tr && <div className="panel" role="tabpanel">
            <p className="muted small" style={{ marginBottom: 12 }}>Compared message by message, using only what the client wrote. When a value is replaced, the brief uses the newest one. When two values disagree and the client did not say which is right, both stay and a question is added.</p>
            {tr.events.length === 0 && <p className="muted">No changes or conflicts found.</p>}
            {tr.events.map(e => (
              <article key={e.id} className={`event ev-${e.type}`}>
                <div className="fc-top"><span className={`badge b-${e.type}`}>{EVENT_LABEL[e.type]}</span><span className="chip">{e.topic}</span></div>
                <h4>{e.title}</h4>
                <div className="change-line">
                  {e.from && <><s>“{e.from.quote}”</s><span className="arrow">→</span></>}
                  <span className="new">“{e.to.quote}”</span>
                  <small>{e.from ? `Message ${e.from.msg + 1} (${tr.messages[e.from.msg]?.sender}) → message ${e.to.msg + 1} (${tr.messages[e.to.msg]?.sender})` : `Message ${e.to.msg + 1} (${tr.messages[e.to.msg]?.sender})`}</small>
                </div>
                <p>{e.note}</p>
              </article>
            ))}
            {tr.scopeGrowth > 0 && <p className="notice">{tr.scopeGrowth} request{tr.scopeGrowth === 1 ? ' was' : 's were'} added after the first message. Worth checking that the price and date still fit.</p>}
          </div>}

          {tab === 'timeline' && tr && <div className="panel" role="tabpanel">
            <p className="muted small" style={{ marginBottom: 12 }}>What the client asked for, message by message. Struck-through items were replaced later.</p>
            <div className="tbl"><table><thead><tr><th>#</th><th>From</th><th>What they asked</th></tr></thead><tbody>
              {tr.timeline.map(row => (
                <tr key={row.message.id}>
                  <td>{row.message.index + 1}</td>
                  <td>{row.message.sender}{row.client ? '' : <span className="muted"> (not client)</span>}{row.message.time && <div className="muted small">{row.message.time}</div>}</td>
                  <td>{row.client ? (row.items.length ? row.items.map((it, i) => (
                    <span key={i} className={`tl-item ${it.state}`} title={`“${it.quote}”`}>
                      {it.state !== 'new' && it.state !== 'superseded' && <span className={`badge b-${it.state === 'removed' ? 'removed' : it.state}`}>{it.state === 'removed' ? 'Dropped' : it.state === 'clash' ? 'Conflict' : it.state[0].toUpperCase() + it.state.slice(1)}</span>}
                      {it.label}
                    </span>
                  )) : <span className="muted">No requirement in this message</span>) : <span className="muted">Not counted</span>}</td>
                </tr>
              ))}
            </tbody></table></div>
          </div>}

          {tab === 'decisions' && <div className="panel grid" role="tabpanel">
            {[...a.areas].sort((x, y) => x.priority - y.priority).map(x => (
              <article key={x.id} className={`area ar-${x.label}`}>
                <div className="fc-top"><span className={`badge b-${x.label}`}>{LABEL[x.label]}</span><span className="chip">P{x.priority}</span></div>
                <h4>{x.title}</h4>
                {x.quote && <blockquote>“{x.quote}”</blockquote>}
                {x.label !== 'na' && <p>{x.note}</p>}
                {x.model && <p className="muted small"><b>Model picked up:</b> {x.model.why.length ? x.model.why.map(w => `“${w}”`).join(', ') : 'overall wording'}</p>}
                {(x.label === 'missing' || x.label === 'unclear') && <p className="muted small"><b>Why it matters:</b> {x.whyItMatters}</p>}
              </article>
            ))}
          </div>}

          {tab === 'brief' && <div className="panel" role="tabpanel">
            <div className="actions">
              <ExportButtons build={exportDoc} notify={notify} />
              <button className="btn ghost" onClick={() => copy(markdown).then(() => notify('Brief copied'))}>Copy text</button>
              <button className="btn ghost" onClick={() => download('brief.md', markdown, 'text/markdown')}>.md</button>
              <button className="btn ghost" onClick={() => download('analysis.json', JSON.stringify(a, null, 2), 'application/json')}>JSON</button>
            </div>
            <div className="field" style={{ maxWidth: 360, marginBottom: 14 }}><span>Project name (used in the PDF and Word file)</span><input type="text" value={projectName} placeholder={detected || 'Untitled project'} onChange={e => setProjectName(e.target.value)} maxLength={60} /></div>
            <p className="muted small" style={{ marginBottom: 12 }}>Built only from details the client wrote. Anything you type over it is kept apart in the exports, under “Notes added by you”.</p>
            {sections.map(s => (
              <label key={s.id} className="sec">
                <span>{s.title}{edits[s.id] !== undefined && <button type="button" className="link" onClick={() => setEdits(e => { const n = { ...e }; delete n[s.id]; return n; })}>Reset</button>}</span>
                <textarea value={value(s.id, s.lines)} rows={Math.max(2, value(s.id, s.lines).split('\n').length + 1)} onChange={e => setEdits(x => ({ ...x, [s.id]: e.target.value }))} />
              </label>
            ))}
          </div>}

          {tab === 'checklist' && <div className="panel" role="tabpanel">
            <div className="bar" aria-label="Checklist progress"><i style={{ width: `${doable ? (done / doable) * 100 : 0}%` }} /></div>
            <p className="muted small">{done} of {doable} deliverables ticked off</p>
            <h4>Confirmed work</h4>
            {checklist.filter(i => i.status === 'confirmed').map(i => <label key={i.id} className="ck"><input type="checkbox" checked={!!checks[i.id]} onChange={e => setChecks(c => ({ ...c, [i.id]: e.target.checked }))} /><span>{i.text}<small>“{i.quote}”</small></span></label>)}
            {doable === 0 && <p className="muted">Nothing is confirmed yet.</p>}
            <h4>To confirm with the client</h4>
            {checklist.filter(i => i.status === 'tbc').map(i => <p key={i.id} className="tbc">– {i.text}</p>)}
            <div className="actions" style={{ marginTop: 12 }}><button className="btn ghost" onClick={() => copy(checklist.map(i => `${i.status === 'tbc' ? '[ ]' : '[x]'} ${i.text}`).join('\n')).then(() => notify('Checklist copied'))}>Copy checklist</button></div>
          </div>}

          {tab === 'questions' && <div className="panel" role="tabpanel">
            <p className="muted small">Most important first. Untick any you do not need.</p>
            {questions.map(q => (
              <label key={q.id} className="q">
                <input type="checkbox" checked={!off[q.id]} onChange={e => setOff(o => ({ ...o, [q.id]: !e.target.checked }))} />
                <span><em className={`pri p${q.priority}`}>{PRI[q.priority]}</em>{q.text}<small>{q.why}</small></span>
              </label>
            ))}
            {questions.length === 0 && <p className="muted">No open questions. Every area is covered.</p>}

            <ShareBox questions={chosen} project={project} mode={mode} clients={thread ? clients : undefined} request={text} notify={notify} />

            <div className="box">
              <h4>Or copy them as a message</h4>
              <div className="row" style={{ margin: '8px 0' }}>
                <div className="seg" role="group" aria-label="Channel">{(['whatsapp', 'email'] as Channel[]).map(c => <button key={c} aria-pressed={channel === c} className={channel === c ? 'on' : ''} onClick={() => setChannel(c)}>{c === 'whatsapp' ? 'WhatsApp / chat' : 'Email'}</button>)}</div>
                <div className="seg" role="group" aria-label="Tone">{(['friendly', 'formal'] as Tone[]).map(t => <button key={t} aria-pressed={tone === t} className={tone === t ? 'on' : ''} onClick={() => setTone(t)}>{t === 'friendly' ? 'Friendly' : 'Formal'}</button>)}</div>
              </div>
              <textarea readOnly rows={Math.min(14, message.split('\n').length + 1)} value={message} aria-label="Message preview" />
              <div className="actions" style={{ marginTop: 8 }}><button className="btn" onClick={() => copy(message).then(() => notify('Message copied'))}>Copy message</button></div>
            </div>

            <ReceiveBox received={received} onReceive={setReceived} onClear={() => setReceived(null)} reply={reply} onReply={setReply}
              hint={thread ? 'Paste the message that contains the client’s answers link. Their answers are added to the conversation as a new message.' : 'BriefReady re-reads the request together with the reply and shows what got settled. A message with an answers link loads the structured answers.'} />
            {trip && <div className="box trip">
              <div className="bar"><i style={{ width: `${trip.total ? (trip.resolved.length / trip.total) * 100 : 100}%` }} /></div>
              <p><b>{trip.resolved.length} of {trip.total}</b> open areas resolved · readiness {trip.delta >= 0 ? '+' : ''}{trip.delta} points</p>
              {trip.resolved.map(x => <p key={x.id} className="ok">Resolved: {x.title}{x.quote ? `: “${x.quote}”` : ''}</p>)}
              {trip.improved.map(x => <p key={x.id} className="part">Better, still vague: {x.title}</p>)}
              {trip.open.map(x => <p key={x.id} className="muted">Still open: {x.title}</p>)}
            </div>}
          </div>}

          {tab === 'evidence' && <Evidence />}
        </main>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
      <pre className="print-only">{markdown}</pre>
    </div>
  );
}

