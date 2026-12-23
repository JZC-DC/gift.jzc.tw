/** 測試用：以記憶體模擬 Google Drive API */
import type { DriveDB, DriveCard } from '@/lib/driveFile';

export interface FakeFile { id: string; name: string; space: string; content: string; created: number; modified: number; revisions: string[]; revContent: Map<string, string> }

export class FakeDrive {
  files = new Map<string, FakeFile>();
  seq = 0;
  writes = 0;
  failKeyRead = false;
  failCreate = false;
  add(name: string, space: string, content: string) {
    const id = `f${++this.seq}`;
    const t = this.seq;
    this.files.set(id, { id, name, space, content, created: t, modified: t, revisions: [`r${t}`], revContent: new Map([[`r${t}`, content]]) });
    return id;
  }
  byName(name: string) {
    return [...this.files.values()].filter((f) => f.name === name);
  }
  fetch = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    const method = (init.method || 'GET').toUpperCase();
    const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200 });
    const path = url.pathname;

    if (path === '/drive/v3/files' && method === 'GET') {
      const name = /name='([^']+)'/.exec(url.searchParams.get('q') || '')![1];
      const space = url.searchParams.get('spaces');
      const desc = (url.searchParams.get('orderBy') || '').includes('modifiedTime');
      const list = [...this.files.values()]
        .filter((f) => f.name === name && f.space === space)
        .sort((a, b) => (desc ? b.modified - a.modified : a.created - b.created));
      return json({ files: list.map((f) => ({ id: f.id })) });
    }
    if (path === '/drive/v3/files' && method === 'POST') {
      if (this.failCreate) return new Response(JSON.stringify({ error: { errors: [{ reason: 'storageQuotaExceeded' }], message: 'quota' } }), { status: 403 });
      const meta = JSON.parse(String(init.body));
      const space = meta.parents[0] === 'appDataFolder' ? 'appDataFolder' : 'drive';
      return json({ id: this.add(meta.name, space, '') });
    }
    if (path === '/upload/drive/v3/files' && method === 'POST') {
      const form = init.body as FormData;
      const meta = JSON.parse(await blobText(form.get('metadata') as Blob));
      const body = await blobText(form.get('file') as Blob);
      const space = meta.parents[0] === 'appDataFolder' ? 'appDataFolder' : 'drive';
      return json({ id: this.add(meta.name, space, body) });
    }
    let m = /^\/upload\/drive\/v3\/files\/([^/]+)$/.exec(path);
    if (m && method === 'PATCH') {
      const f = this.files.get(m[1])!;
      f.content = String(init.body);
      f.modified = ++this.seq;
      f.revisions.push(`r${this.seq}`);
      f.revContent.set(`r${this.seq}`, f.content);
      if (f.name !== 'zj-card-key.json') this.writes++;
      return json({});
    }
    m = /^\/drive\/v3\/files\/([^/]+)\/revisions$/.exec(path);
    if (m) return json({ revisions: this.files.get(m[1])!.revisions.map((id) => ({ id })) });
    m = /^\/drive\/v3\/files\/([^/]+)\/revisions\/([^/]+)$/.exec(path);
    if (m && method === 'GET') {
      return new Response(this.files.get(m[1])!.revContent.get(m[2]) ?? '', { status: 200 });
    }
    if (m && method === 'DELETE') {
      const f = this.files.get(m[1])!;
      f.revisions = f.revisions.filter((r) => r !== m![2]);
      return new Response(null, { status: 204 });
    }
    m = /^\/drive\/v3\/files\/([^/]+)$/.exec(path);
    if (m && method === 'DELETE') {
      this.files.delete(m[1]);
      return new Response(null, { status: 204 });
    }
    if (m && method === 'GET') {
      const f = this.files.get(m[1]);
      if (!f) return new Response('not found', { status: 404 });
      if (this.failKeyRead && f.name === 'zj-card-key.json') return new Response('boom', { status: 500 });
      return new Response(f.content, { status: 200 });
    }
    throw new Error(`Unhandled ${method} ${url}`);
  };
}

const blobText = (b: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result));
  r.onerror = () => reject(r.error);
  r.readAsText(b);
});

export const card = (id: string, amount: number): DriveCard => ({
  id, merchant: '7-11', name: '7-11 商品卡', barcode: `00000000000000${id}`.slice(-16), secondaryBarcode: 'PIN' + id,
  amount, createdAt: 1, deletedAt: null, status: 'Active',
});
export const dbOf = (cards: DriveCard[]): DriveDB => ({ version: 1, lastModified: 1, cards, customMerchants: [] });
