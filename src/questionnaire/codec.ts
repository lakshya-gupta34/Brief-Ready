// Packs a small JSON object into a URL-safe string, compressed when the browser or Node supports it.
// This is what lets a questionnaire travel as a link with no server and no database.

function toB64Url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64Url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}
async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const w = stream.writable.getWriter();
  w.write(bytes as BufferSource).catch(() => {});
  w.close().catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
const canZip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function encodePayload(value: unknown): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(value));
  if (canZip()) {
    try { return 'z.' + toB64Url(await pipe(raw, new CompressionStream('deflate-raw'))); } catch { /* fall through */ }
  }
  return 'p.' + toB64Url(raw);
}

export async function decodePayload<T = unknown>(code: string): Promise<T> {
  const i = code.indexOf('.');
  if (i < 1) throw new Error('This link is not a BriefReady code.');
  const kind = code.slice(0, i), body = code.slice(i + 1);
  try {
    const bytes = fromB64Url(body);
    const raw = kind === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : kind === 'p' ? bytes : null;
    if (!raw) throw new Error('unknown');
    return JSON.parse(new TextDecoder().decode(raw)) as T;
  } catch {
    throw new Error('This link looks damaged. Ask for a new one.');
  }
}
