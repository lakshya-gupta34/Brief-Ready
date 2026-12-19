import { jsPDF } from 'jspdf';
import type { ExportDoc, ExportLine } from './model';
import { STATUS_LABEL } from './model';

export interface FontLoader { (file: 'NotoSans-Regular.ttf' | 'NotoSans-Bold.ttf'): Promise<ArrayBuffer> }

const INK: [number, number, number] = [31, 41, 55];
const MUTED: [number, number, number] = [107, 114, 128];
const RULE: [number, number, number] = [209, 213, 219];
const ACCENT: [number, number, number] = [30, 64, 175];
const COLORS: Record<string, [number, number, number]> = { confirmed: [21, 128, 61], changed: [30, 64, 175], unclear: [180, 83, 9], tbc: [107, 114, 128], note: [107, 114, 128] };

/** The built-in PDF fonts cannot draw Hindi, and plain PDF text has no shaping for it. Say so instead of printing boxes. */
export const pdfSafe = (s: string) => s.replace(/[\u0900-\u097f][\u0900-\u097f\s]*[\u0900-\u097f]|[\u0900-\u097f]/g, '[Hindi text: see the Word version]').replace(/[\u200b-\u200f\u2028\u2029]/g, '');

function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function makePdf(doc: ExportDoc, loadFont: FontLoader): Promise<Uint8Array> {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [file, style] of [['NotoSans-Regular.ttf', 'normal'], ['NotoSans-Bold.ttf', 'bold']] as const) {
    pdf.addFileToVFS(file, b64(await loadFont(file)));
    pdf.addFont(file, 'Noto', style);
  }
  pdf.setProperties({ title: `${doc.title}: ${doc.project}`, subject: 'Project brief prepared with BriefReady', creator: 'BriefReady' });

  const W = 210, H = 297, M = 18, CW = W - 2 * M;
  let y = M;
  const font = (bold: boolean, size: number, color = INK) => { pdf.setFont('Noto', bold ? 'bold' : 'normal'); pdf.setFontSize(size); pdf.setTextColor(...color); };
  const wrap = (t: string, w: number) => pdf.splitTextToSize(pdfSafe(t), w) as string[];
  const need = (h: number) => { if (y + h > H - 20) { pdf.addPage(); y = M; } };

  // title block
  font(true, 8, ACCENT); pdf.text('BRIEFREADY', M, y); y += 7;
  font(true, 21); pdf.text(wrap(doc.project, CW)[0], M, y); y += 8;
  font(false, 10, MUTED); pdf.text(`${doc.title}  ·  Prepared ${doc.prepared}  ·  ${doc.mode === 'thread' ? 'From a conversation' : 'From a single request'}`, M, y); y += 5;
  pdf.setDrawColor(...RULE); pdf.line(M, y, W - M, y); y += 7;

  // summary strip
  font(true, 26, ACCENT); pdf.text(String(doc.readiness.score), M, y + 7);
  font(false, 8, MUTED); pdf.text('READINESS / 100', M, y + 12);
  font(true, 11); pdf.text(doc.readiness.band, M + 34, y + 3);
  font(false, 9.5, MUTED);
  pdf.text(`${doc.counts.confirmed} confirmed   ·   ${doc.counts.unclear} unclear   ·   ${doc.counts.missing} missing`, M + 34, y + 9);
  pdf.text(`${doc.audit.quoted} quoted statements   ·   ${doc.audit.assumptions} assumptions made   ·   ${doc.audit.tbc} items to be confirmed`, M + 34, y + 14);
  y += 24;

  const drawLine = (l: ExportLine) => {
    const textW = CW - 30, label = STATUS_LABEL[l.status];
    const t = wrap(l.text, textW);
    const q = l.quote ? wrap(`Client wrote: ${l.quote}`, textW) : [];
    const src = l.source ? wrap(`Source: ${l.source}`, textW) : [];
    need(t.length * 4.6 + q.length * 4.2 + src.length * 3.9 + 4);
    font(true, 7, COLORS[l.status]); pdf.text(label.toUpperCase(), M, y);
    font(false, 10.5); pdf.text(t, M + 30, y); y += t.length * 4.6;
    if (q.length) { font(false, 9.5, [55, 65, 81]); pdf.text(q, M + 30, y); y += q.length * 4.2; }
    if (src.length) { font(false, 8, MUTED); pdf.text(src, M + 30, y); y += src.length * 3.9; }
    y += 2.4;
  };
  const heading = (t: string) => {
    need(18); y += 3; font(true, 12.5, ACCENT); pdf.text(pdfSafe(t), M, y); y += 2;
    pdf.setDrawColor(...RULE); pdf.line(M, y, W - M, y); y += 5.5;
  };

  for (const s of doc.sections) { heading(s.title); s.lines.forEach(drawLine); }

  if (doc.answers.length) {
    heading('Questionnaire answers');
    for (const a of doc.answers) {
      const q = wrap(`${a.n}. ${a.question}`, CW), t = wrap(a.answer, CW - 6);
      need(q.length * 4.4 + t.length * 4.6 + 4);
      font(false, 9.5, MUTED); pdf.text(q, M, y); y += q.length * 4.4;
      font(true, 10.5); pdf.text(t, M + 6, y); y += t.length * 4.6 + 2.4;
    }
  }
  if (doc.notes.length) { heading('Notes added by you (not from the client)'); doc.notes.forEach(drawLine); }

  // footer on every page
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(...RULE); pdf.line(M, H - 14, W - M, H - 14);
    font(false, 8, MUTED);
    pdf.text('Draft prepared with BriefReady. Confirmed items quote the client; nothing else is stated as fact.', M, H - 9.5);
    pdf.text(`Page ${i} of ${pages}`, W - M, H - 9.5, { align: 'right' });
  }
  return new Uint8Array(pdf.output('arraybuffer'));
}
