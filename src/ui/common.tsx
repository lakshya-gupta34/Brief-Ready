import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Analysis, Finding, Label } from '../engine';
import type { ExportDoc } from '../export/model';

export const LABEL: Record<Label | 'na', string> = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing', na: 'Not needed' };
export const KIND: Record<string, string> = { deliverable: 'Deliverable', feature: 'Feature', constraint: 'Constraint', date: 'Date', responsibility: 'Responsibility', vague: 'Vague wording', decision: 'Open decision' };
export const PRI = ['', 'Ask first', 'Important', 'Nice to know'];

export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
}
export function saveBlob(name: string, blob: Blob) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = u; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
export const download = (name: string, content: string, type: string) => saveBlob(name, new Blob([content], { type }));

export function Highlighted({ text, offset, findings, activeId, onPick }: { text: string; offset: number; findings: Finding[]; activeId: string | null; onPick: (f: Finding) => void }) {
  const items = findings
    .filter(f => f.start !== null && f.kind !== 'decision' && f.start >= offset && f.end! <= offset + text.length && f.label !== 'missing')
    .sort((a, b) => a.start! - b.start! || (b.end! - b.start!) - (a.end! - a.start!));
  const out: ReactNode[] = [];
  let pos = 0;
  for (const f of items) {
    const s = f.start! - offset, e = f.end! - offset;
    if (s < pos) continue;
    out.push(text.slice(pos, s));
    out.push(<mark key={f.id} data-id={f.id} className={`mk mk-${f.label}${f.id === activeId ? ' on' : ''}`} title={`${LABEL[f.label]}: ${f.title}`} onClick={() => onPick(f)}>{text.slice(s, e)}</mark>);
    pos = e;
  }
  out.push(text.slice(pos));
  return <p className="orig-text">{out}</p>;
}

export function FindingCard({ f, active, onPick }: { f: Finding; active: boolean; onPick: (f: Finding) => void }) {
  return (
    <article className={`fc fc-${f.label}${active ? ' on' : ''}`} data-card={f.id} onClick={() => onPick(f)}>
      <div className="fc-top">
        <span className={`badge b-${f.label}`}>{LABEL[f.label]}</span>
        <span className="chip">{KIND[f.kind]}</span>
        {f.source === 'ai' && <span className="chip ai">AI, quote verified</span>}
        {f.source === 'model' && <span className="chip ai">Model suggestion</span>}
        {f.origin === 'reply' && <span className="chip">From reply</span>}
        <span className="conf" title="Confidence of the match">{Math.round(f.confidence * 100)}%</span>
      </div>
      <h4>{f.title}</h4>
      {f.quote && <blockquote>“{f.quote}”</blockquote>}
      <p>{f.note}</p>
      {f.suggestion && <p className="tip"><b>Try:</b> {f.suggestion}</p>}
    </article>
  );
}

/** Counts the readiness score up from its previous value. Display only. */
function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current;
    prev.current = to;
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1200);
      setN(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
}

export function Summary({ a, children, extra }: { a: Analysis; children?: ReactNode; extra?: string }) {
  const open = a.areas.filter(x => x.label === 'missing' || x.label === 'unclear').length;
  const tone = a.readiness < 40 ? 'low' : a.readiness < 65 ? 'mid' : 'high';
  return (
    <section className="panel-box summary" aria-label="Brief readiness">
      <div className={`score ${tone}`} role="img" aria-label={`Readiness ${a.readiness} out of 100`}><svg className="ring" viewBox="0 0 120 120" aria-hidden="true"><circle className="ring-bg" cx="60" cy="60" r="52" pathLength="100" /><circle className="ring-fg" cx="60" cy="60" r="52" pathLength="100" style={{ '--p': a.readiness } as CSSProperties} /></svg><b><CountUp to={a.readiness} /></b><span>/ 100</span></div>
      <div className="sum-main">
        <p className="eyebrow">Brief readiness</p>
        <h2>{a.band}</h2>
        <div className="meter" aria-hidden="true"><i style={{ width: `${a.readiness}%` }} /></div>
        <p className="muted small">{open} decision area{open === 1 ? '' : 's'} still open · {a.vagueCount} vague word{a.vagueCount === 1 ? '' : 's'} · {a.tensions.length} conflict{a.tensions.length === 1 ? '' : 's'}{extra ? ` · ${extra}` : ''}</p>
      </div>
      <div className="tally">{(['confirmed', 'unclear', 'missing'] as Label[]).map(l => <div key={l} className={`t-${l}`}><b>{a.counts[l]}</b><span>{LABEL[l]}</span></div>)}</div>
      {children}
    </section>
  );
}

/** Builds the PDF or Word file only when asked, so the export code is not part of the first page load. */
export function ExportButtons({ build, notify }: { build: () => ExportDoc; notify: (m: string) => void }) {
  const [busy, setBusy] = useState<'pdf' | 'docx' | null>(null);
  const go = async (kind: 'pdf' | 'docx') => {
    setBusy(kind);
    try {
      const m = await import('../export');
      const f = kind === 'pdf' ? await m.exportPdf(build()) : await m.exportDocx(build());
      saveBlob(f.name, f.blob);
      notify(`${kind === 'pdf' ? 'PDF' : 'Word file'} downloaded`);
    } catch (e) { notify(e instanceof Error ? e.message : 'Export failed'); }
    finally { setBusy(null); }
  };
  return <>
    <button className="btn" disabled={!!busy} onClick={() => go('pdf')}>{busy === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}</button>
    <button className="btn" disabled={!!busy} onClick={() => go('docx')}>{busy === 'docx' ? 'Preparing Word file…' : 'Download Word'}</button>
  </>;
}
