export * from './model';
export type { FontLoader } from './pdf';

/** The browser side: builds the file on demand (the PDF and Word code is only downloaded when someone exports). */
export async function exportPdf(doc: import('./model').ExportDoc): Promise<{ name: string; blob: Blob }> {
  const { makePdf } = await import('./pdf');
  const { fileBase } = await import('./model');
  const base = import.meta.env.BASE_URL || '/';
  const bytes = await makePdf(doc, async f => {
    const r = await fetch(`${base}fonts/${f}`);
    if (!r.ok) throw new Error('Could not load the PDF font.');
    return r.arrayBuffer();
  });
  return { name: `${fileBase(doc)}.pdf`, blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }) };
}
export async function exportDocx(doc: import('./model').ExportDoc): Promise<{ name: string; blob: Blob }> {
  const { makeDocx } = await import('./docx');
  const { fileBase } = await import('./model');
  const bytes = await makeDocx(doc);
  return { name: `${fileBase(doc)}.docx`, blob: new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) };
}
