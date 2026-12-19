import { AlignmentType, BorderStyle, Document, Footer, Header, Packer, PageNumber, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
import type { ExportDoc, ExportLine } from './model';
import { STATUS_LABEL } from './model';

const INK = '1F2937', MUTED = '6B7280', ACCENT = '1E40AF';
const COLOR: Record<string, string> = { confirmed: '15803D', changed: '1E40AF', unclear: 'B45309', tbc: '6B7280', note: '6B7280' };
const FONT = 'Calibri';

const run = (text: string, o: { bold?: boolean; italics?: boolean; color?: string; size?: number } = {}) =>
  new TextRun({ text, font: FONT, bold: o.bold, italics: o.italics, color: o.color ?? INK, size: o.size ?? 21 });

function lineParas(l: ExportLine): Paragraph[] {
  const out: Paragraph[] = [new Paragraph({
    spacing: { before: 90, after: 20 },
    children: [run(`${STATUS_LABEL[l.status].toUpperCase()}  `, { bold: true, color: COLOR[l.status], size: 15 }), run(l.text)],
  })];
  if (l.quote) out.push(new Paragraph({ indent: { left: 360 }, spacing: { after: 10 }, children: [run('Client wrote: ', { color: MUTED, size: 19 }), run(l.quote, { italics: true, color: '374151', size: 19 })] }));
  if (l.source) out.push(new Paragraph({ indent: { left: 360 }, spacing: { after: 40 }, children: [run(`Source: ${l.source}`, { color: MUTED, size: 16 })] }));
  return out;
}

const heading = (t: string) => new Paragraph({
  spacing: { before: 280, after: 80 }, keepNext: true,
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'D1D5DB', space: 2 } },
  children: [run(t, { bold: true, color: ACCENT, size: 26 })],
});

const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const cell = (children: Paragraph[], w: number) => new TableCell({
  width: { size: w, type: WidthType.PERCENTAGE }, children,
  borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
  shading: { type: ShadingType.CLEAR, fill: 'F3F4F6', color: 'auto' }, margins: { top: 100, bottom: 100, left: 160, right: 160 },
});

export async function makeDocx(doc: ExportDoc): Promise<Uint8Array> {
  const body: (Paragraph | Table)[] = [
    new Paragraph({ spacing: { after: 40 }, children: [run('BRIEFREADY', { bold: true, color: ACCENT, size: 16 })] }),
    new Paragraph({ spacing: { after: 40 }, children: [run(doc.project, { bold: true, size: 44 })] }),
    new Paragraph({ spacing: { after: 200 }, children: [run(`${doc.title}  ·  Prepared ${doc.prepared}  ·  ${doc.mode === 'thread' ? 'From a conversation' : 'From a single request'}`, { color: MUTED, size: 19 })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({ children: [
        cell([new Paragraph({ children: [run(String(doc.readiness.score), { bold: true, color: ACCENT, size: 52 })] }), new Paragraph({ children: [run('READINESS / 100', { color: MUTED, size: 14 })] })], 22),
        cell([
          new Paragraph({ spacing: { after: 40 }, children: [run(doc.readiness.band, { bold: true, size: 24 })] }),
          new Paragraph({ children: [run(`${doc.counts.confirmed} confirmed  ·  ${doc.counts.unclear} unclear  ·  ${doc.counts.missing} missing`, { color: MUTED, size: 19 })] }),
          new Paragraph({ children: [run(`${doc.audit.quoted} quoted statements  ·  ${doc.audit.assumptions} assumptions made  ·  ${doc.audit.tbc} items to be confirmed`, { color: MUTED, size: 19 })] }),
        ], 78),
      ] })],
    }),
  ];
  for (const s of doc.sections) { body.push(heading(s.title)); s.lines.forEach(l => body.push(...lineParas(l))); }
  if (doc.answers.length) {
    body.push(heading('Questionnaire answers'));
    for (const a of doc.answers) {
      body.push(new Paragraph({ spacing: { before: 90, after: 10 }, children: [run(`${a.n}. ${a.question}`, { color: MUTED, size: 19 })] }));
      body.push(new Paragraph({ indent: { left: 360 }, spacing: { after: 40 }, children: [run(a.answer, { bold: true })] }));
    }
  }
  if (doc.notes.length) { body.push(heading('Notes added by you (not from the client)')); doc.notes.forEach(l => body.push(...lineParas(l))); }

  const file = new Document({
    creator: 'BriefReady', title: `${doc.title}: ${doc.project}`, description: 'Project brief prepared with BriefReady',
    styles: { default: { document: { run: { font: FONT, size: 21, color: INK } } } },
    sections: [{
      properties: { page: { margin: { top: 1100, bottom: 1100, left: 1100, right: 1100 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(doc.project, { color: MUTED, size: 16 })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
        run('Draft prepared with BriefReady. Confirmed items quote the client; nothing else is stated as fact.   Page ', { color: MUTED, size: 15 }),
        new TextRun({ children: [PageNumber.CURRENT], font: FONT, color: MUTED, size: 15 }),
      ] })] }) },
      children: body,
    }],
  });
  return new Uint8Array(await Packer.toArrayBuffer(file));
}
