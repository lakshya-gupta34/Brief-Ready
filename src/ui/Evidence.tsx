import { useState } from 'react';
import { analyzeThread } from '../engine';
import evalData from '../ml/eval.json';
import report from '../ml/report.json';
import { THREADS } from '../../tests/threads';

type PerSet = { micro_f1: number; abstain?: { band_pairs: number; band_precision: number; confident_precision: number; positives_in_band: number; positives_total: number } };
const sets = report.sets as unknown as Record<'english' | 'hinglish', { size: number; round2: PerSet; round3: PerSet }>;

export function Evidence() {
  const [run, setRun] = useState<{ name: string; ok: boolean; got: string; want: string }[] | null>(null);
  const go = () => setRun(THREADS.map(c => {
    const got = analyzeThread(c.text, { clients: c.clients }).events.map(e => `${e.type} ${e.topic}`).sort().join(', ') || 'no changes';
    const want = c.expect.map(e => `${e.type} ${e.topic}`).sort().join(', ') || 'no changes';
    return { name: c.name, ok: got === want, got, want };
  }));
  const ab = sets.english.round3.abstain!;
  const h = evalData.hinglish;
  return (
    <div className="panel" role="tabpanel">
      <h4>1. The on-device model (Round 3)</h4>
      <p>A small classifier trained for this project. It reads one sentence at a time and says which of 15 things it covers. It now reads English, Hinglish and Hindi (Devanagari). It runs in your browser: no API key, nothing leaves your device.</p>
      <div className="tbl"><table>
        <thead><tr><th>Test set (hand-written, scored once)</th><th>Sentences</th><th>Round 2 model</th><th>Round 3 model</th><th>Round 3 + rules</th></tr></thead>
        <tbody>
          <tr><td>English</td><td>{sets.english.size}</td><td>{sets.english.round2.micro_f1.toFixed(2)}</td><td><b>{sets.english.round3.micro_f1.toFixed(2)}</b></td><td>{evalData.clause.hybrid.micro.toFixed(2)}</td></tr>
          <tr><td>Hinglish and Hindi</td><td>{sets.hinglish.size}</td><td>{sets.hinglish.round2.micro_f1.toFixed(2)}</td><td><b>{sets.hinglish.round3.micro_f1.toFixed(2)}</b></td><td>{h.hybrid.micro.toFixed(2)}</td></tr>
        </tbody></table></div>
      <p className="muted small">Micro-F1. “Rules only” scores {evalData.clause.rules.micro.toFixed(2)} on English and {h.rules.micro.toFixed(2)} on Hinglish.</p>
      <h4>2. “Not sure” instead of guessing</h4>
      <p>For each label the model has a decision threshold and a lower “not sure” floor. A sentence that lands in between is not turned into a finding. It is listed under <i>Not sure, please read these yourself</i>. On the English test set, predictions above the threshold were right {Math.round(ab.confident_precision * 100)}% of the time; those in the “not sure” band only {Math.round(ab.band_precision * 100)}%. That gap is why the band exists.</p>
      <h4>3. Conversations</h4>
      <p>{THREADS.length} labelled conversations (budget raised, deadline moved, feature added or dropped, two conflicting values, plus controls where nothing changes). Run them live in your browser:</p>
      <div className="actions"><button className="btn ghost sm" onClick={go}>Run the {THREADS.length} conversations</button></div>
      {run && <div className="tbl"><table><thead><tr><th>Conversation</th><th>Expected</th><th>Found</th><th /></tr></thead><tbody>
        {run.map(r => <tr key={r.name}><td>{r.name}</td><td>{r.want}</td><td>{r.got}</td><td><span className={`badge ${r.ok ? 'b-confirmed' : 'b-missing'}`}>{r.ok ? 'Pass' : 'Fail'}</span></td></tr>)}
      </tbody></table><p className="small" style={{ marginTop: 8 }}><b>{run.filter(r => r.ok).length} of {run.length}</b> match.</p></div>}
      <h4>Rules of the tool</h4>
      <ul className="facts">
        <li>Nothing becomes “Confirmed” without the client’s own words. The model and the AI helper can only raise “Missing” to “Unclear”.</li>
        <li>Every quote is checked against the pasted text. In a conversation only the client’s messages count, and a value the client replaced is not used.</li>
        <li>Every exported line shows its quote and where it came from.</li>
      </ul>
      <h4>Limits, honestly</h4>
      <ul className="facts">
        <li>The test sentences and the 15 conversations were written by the team, so treat the scores as an estimate.</li>
        <li>The model is a linear classifier on word and letter features, not a transformer. Training data is mostly synthetic.</li>
        <li>Hinglish spelling varies a lot. Unusual spellings can be missed, and the “not sure” list is there for those.</li>
        <li>PDF export cannot print Devanagari text. Quotes in Hindi appear in the Word export.</li>
      </ul>
    </div>
  );
}
