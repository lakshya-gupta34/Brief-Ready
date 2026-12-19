import { useEffect, useState } from 'react';
import { DEMO, DEMO_THREADS } from './demo';
import { readAnswers } from './questionnaire/form';
import type { AnswerPayload } from './questionnaire/form';
import ClientForm from './views/ClientForm';
import Workspace from './views/Workspace';

export { Workspace };

type Mode = 'request' | 'thread';
type Route = { name: 'home' } | { name: 'form'; code: string } | { name: 'answers'; code: string };

function readRoute(): Route {
  const h = typeof window === 'undefined' ? '' : window.location.hash;
  const f = /^#\/form\/([A-Za-z0-9_.-]+)/.exec(h);
  if (f) return { name: 'form', code: f[1] };
  const a = /^#\/answers\/([A-Za-z0-9_.-]+)/.exec(h);
  return a ? { name: 'answers', code: a[1] } : { name: 'home' };
}

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#0F4C5C" />
      <path className="lp" pathLength="100" d="M12 9h10.5a6 6 0 0 1 2.6 11.4A6.4 6.4 0 0 1 22.5 33H12z" fill="none" stroke="#FFFAF0" strokeWidth="2.6" strokeLinejoin="round" />
      <path className="lp" pathLength="100" d="M12 20.4h10" stroke="#FFFAF0" strokeWidth="2.6" />
      <circle className="ld" cx="30.5" cy="10" r="3.4" fill="#E36414" />
    </svg>
  );
}

function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 340 250" role="img" aria-label="A brief with highlighted confirmed, unclear and missing lines, and a question going back to the client">
      <circle className="orbit-ring" cx="170" cy="112" r="104" fill="none" stroke="var(--line-strong)" strokeDasharray="2 7" strokeLinecap="round" />
      <g className="orbit"><circle cx="170" cy="8" r="5" fill="var(--accent-2)" /></g>
      <g className="orbit rev"><circle cx="170" cy="216" r="4" fill="var(--ok)" /></g>
      <ellipse cx="170" cy="236" rx="112" ry="7" fill="currentColor" opacity=".08" />
      <g className="sheet">
        <rect x="52" y="26" width="236" height="164" rx="14" fill="var(--surface)" stroke="var(--line-strong)" />
        <path d="M52 40a14 14 0 0 1 14-14h208a14 14 0 0 1 14 14v10H52z" fill="var(--accent)" />
        <circle cx="70" cy="38" r="4" fill="var(--accent-2)" />
        <circle cx="84" cy="38" r="4" fill="var(--accent-soft)" opacity=".7" />
        <rect x="104" y="34" width="70" height="8" rx="4" fill="var(--accent-soft)" opacity=".35" />
        <rect className="hl hl1" x="70" y="64" width="150" height="16" rx="5" fill="var(--mark-ok)" />
        <rect x="70" y="64" width="150" height="16" rx="5" fill="none" />
        <g className="tick t1"><circle cx="246" cy="72" r="10" fill="var(--ok)" /><path d="M241 72l4 4 7-8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></g>
        <rect className="hl hl2" x="70" y="90" width="112" height="16" rx="5" fill="var(--mark-warn)" />
        <g className="tick t2"><circle cx="246" cy="98" r="10" fill="var(--warn)" /><text x="246" y="103" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontWeight="700" fontSize="14" fill="#fff">?</text></g>
        <rect className="miss" x="70" y="116" width="96" height="16" rx="8" fill="none" stroke="var(--bad)" strokeWidth="1.8" strokeDasharray="5 4" />
        <rect x="70" y="142" width="160" height="7" rx="3.5" fill="var(--line)" />
        <rect x="70" y="158" width="120" height="7" rx="3.5" fill="var(--line)" />
      </g>
      <g className="bubble">
        <path d="M20 160h96a10 10 0 0 1 10 10v22a10 10 0 0 1-10 10H54l-14 12v-12H20a10 10 0 0 1-10-10v-22a10 10 0 0 1 10-10z" fill="var(--accent-2)" />
        <circle className="d d1" cx="42" cy="181" r="4" fill="#fff" />
        <circle className="d d2" cx="62" cy="181" r="4" fill="#fff" />
        <circle className="d d3" cx="82" cy="181" r="4" fill="#fff" />
      </g>
      <g className="stamp">
        <g transform="translate(266 160)">
          <g className="wig">
            <g transform="rotate(-9)">
              <rect x="-42" y="-17" width="84" height="34" rx="9" fill="var(--ink)" />
              <text x="0" y="5" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontWeight="700" fontSize="14" fill="var(--bg)">Missing: 3</text>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

function Deco() {
  return (
    <svg className="deco" viewBox="0 0 220 160" aria-hidden="true">
      <defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="var(--ink-3)" /></pattern></defs>
      <rect className="dotgrid" x="0" y="0" width="120" height="84" fill="url(#dots)" opacity=".35" />
      <path className="squig" pathLength="100" d="M20 130c14-18 26 18 40 0s26 18 40 0 26 18 40 0" fill="none" stroke="var(--accent-2)" strokeWidth="3.2" strokeLinecap="round" />
      <circle className="blob b1" cx="176" cy="38" r="26" fill="var(--accent)" opacity=".1" />
      <circle className="blob b2" cx="196" cy="92" r="12" fill="var(--accent-2)" opacity=".22" />
    </svg>
  );
}

function Home({ onStart }: { onStart: (mode: Mode, text: string) => void }) {
  const [mode, setMode] = useState<Mode>('request');
  const [texts, setTexts] = useState<Record<Mode, string>>({ request: '', thread: '' });
  const text = texts[mode];
  const samples = mode === 'request' ? DEMO : DEMO_THREADS;
  const ok = text.trim().length >= 5;
  return (
    <div className="home">
      <Deco />
      <section>
        <h1>Know what the client <em>actually</em> said<br />before you build it</h1>
        <p className="lead">Paste a request, or a whole chat or email thread. BriefReady separates what the client confirmed from what is unclear or missing, follows what changed along the way, quotes their exact words, and drafts the brief and the questions to send back.</p>
        <div className="modes" role="tablist">
          <button role="tab" aria-selected={mode === 'request'} className={mode === 'request' ? 'on' : ''} onClick={() => setMode('request')}>Single request</button>
          <button role="tab" aria-selected={mode === 'thread'} className={mode === 'thread' ? 'on' : ''} onClick={() => setMode('thread')}>Conversation</button>
        </div>
        <label className="field"><span>{mode === 'request' ? 'Project request' : 'Chat or email thread'}</span>
          <textarea value={text} onChange={e => setTexts(t => ({ ...t, [mode]: e.target.value }))} rows={mode === 'request' ? 8 : 12}
            placeholder={mode === 'request' ? 'Paste the message or email here…' : 'Paste a WhatsApp export or an email thread. Each message should start with the sender, for example:\n12/01/26, 10:02 am - Rahul: Need a website…'}
            maxLength={mode === 'request' ? 6000 : 30000} />
        </label>
        <div className="samples"><span className="small muted">Try an example:</span>{samples.map(d => <button key={d.name} className="sample" onClick={() => setTexts(t => ({ ...t, [mode]: d.text }))}>{d.name}</button>)}</div>
        <div className="row">
          <button className="btn lg" disabled={!ok} onClick={() => onStart(mode, text)}>{mode === 'request' ? 'Review this request' : 'Review this conversation'}</button>
          <span className="small muted">{text.length.toLocaleString()} characters · analysed in your browser, nothing is stored</span>
        </div>
      </section>
      <aside className="side-note panel-box pad">
        <HeroArt />
        <h3>How it works</h3>
        <ol>
          <li><b>Read.</b> Every point is Confirmed, Unclear or Missing. Confirmed points carry the client’s exact words.</li>
          <li><b>Follow.</b> In a conversation, changed budgets, moved dates, added and dropped features are flagged, and the brief uses the latest value.</li>
          <li><b>Ask.</b> Send one questionnaire link. The client’s answers update the brief.</li>
          <li><b>Export.</b> PDF or Word, every line with its quote and source.</li>
        </ol>
        <p className="muted" style={{ marginTop: 12 }}>Works with English, Hinglish and Hindi.</p>
      </aside>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [session, setSession] = useState<{ mode: Mode; text: string; answers?: AnswerPayload } | null>(null);
  const [dark, setDark] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [needText, setNeedText] = useState<AnswerPayload | null>(null);

  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);
  useEffect(() => { const on = () => setRoute(readRoute()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);

  // A client's answers link opens the whole session again, because the request travels inside the link.
  useEffect(() => {
    if (route.name !== 'answers') return;
    readAnswers(route.code).then(p => {
      if (p.request) setSession({ mode: p.mode, text: p.request, answers: p });
      else setNeedText(p);
    }).catch(e => setLoadErr(e instanceof Error ? e.message : 'Could not open the answers.'));
  }, [route]);

  const home = () => { window.location.hash = ''; setSession(null); setNeedText(null); setLoadErr(''); setRoute({ name: 'home' }); };
  const clientPage = route.name === 'form';

  return (
    <div className="app">
      <header className="top">
        <div className="top-in">
          <button className="brand" onClick={home} aria-label="BriefReady home"><Logo /><b>BriefReady</b><span>Clarify the request before you build it</span></button>
          {!clientPage && <nav className="nav" aria-label="Main">
            <button aria-current={!session && !needText ? 'page' : undefined} onClick={home}>New review</button>
            {session && <button aria-current="page">{session.mode === 'thread' ? 'Conversation' : 'Request'}</button>}
          </nav>}
          <button className="btn ghost sm" onClick={() => setDark(d => !d)} aria-pressed={dark}>{dark ? 'Light' : 'Dark'} mode</button>
        </div>
      </header>
      <main className="page">
        {route.name === 'form' ? <ClientForm code={route.code} />
          : loadErr ? <div className="form-wrap panel-box pad stack"><h2>This link cannot be opened</h2><p className="err" role="alert">{loadErr}</p></div>
          : needText ? <NeedText payload={needText} onDone={(text) => { setSession({ mode: needText.mode, text, answers: needText }); setNeedText(null); }} />
          : session ? <Workspace key={`${session.mode}:${session.text.length}`} text={session.text} mode={session.mode} initialAnswers={session.answers ?? null} onEdit={() => { setSession(null); window.location.hash = ''; }} />
          : <Home onStart={(mode, text) => setSession({ mode, text })} />}
      </main>
      <footer className="foot">Drafts only. A human reviews and sends everything. BriefReady is an aid, not a lawyer or a contract.</footer>
    </div>
  );
}

function NeedText({ payload, onDone }: { payload: AnswerPayload; onDone: (t: string) => void }) {
  const [t, setT] = useState('');
  return (
    <div className="form-wrap panel-box pad stack">
      <h2>Answers received for {payload.project}</h2>
      <p className="muted">The original request was too long to travel inside the link. Paste it again and the answers will be added to it.</p>
      <textarea rows={8} value={t} onChange={e => setT(e.target.value)} placeholder="Paste the original request or conversation…" />
      <div><button className="btn" disabled={t.trim().length < 5} onClick={() => onDone(t)}>Continue</button></div>
    </div>
  );
}
