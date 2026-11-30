/**
 * 端對端遷移測試：以記憶體模擬 Google Drive API，
 * 驗證舊版使用者升級到隨機金鑰 (v3) 時資料不會遺失。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useDriveSync } from './useDriveSync';
import { useAuthStore } from '@/store/useAuthStore';
import { useCardStore } from '@/store/useCardStore';
import { useVaultStore } from '@/store/useVaultStore';
import { encryptDB } from '@/lib/crypto';
import { importDataKey, parseEnvelope, decryptEnvelope } from '@/lib/vault';
import type { DriveDB, DriveCard } from '@/lib/driveFile';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const EMAIL = 'legacy-user@example.com';
const UID = 'google-sub-123';

interface FakeFile { id: string; name: string; space: string; content: string; created: number; modified: number; revisions: string[]; revContent: Map<string, string> }

class FakeDrive {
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

const card = (id: string, amount: number): DriveCard => ({
  id, merchant: '7-11', name: '7-11 商品卡', barcode: `00000000000000${id}`.slice(-16), secondaryBarcode: 'PIN' + id,
  amount, createdAt: 1, deletedAt: null, status: 'Active',
});
const legacyDB = (cards: DriveCard[]): DriveDB => ({ version: 1, lastModified: 1, cards, customMerchants: [] });

function Harness() {
  useDriveSync();
  return null;
}

let root: Root | null = null;
let container: HTMLDivElement;

async function runSession() {
  useAuthStore.setState({ lastSync: null, syncError: false, isSyncing: false });
  container = document.createElement('div');
  root = createRoot(container);
  await act(async () => {
    root!.render(<Harness />);
  });
  for (let i = 0; i < 200; i++) {
    const s = useAuthStore.getState();
    if (s.lastSync || s.syncError) break;
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
  }
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  act(() => root!.unmount());
  root = null;
}

async function readV3(drive: FakeDrive): Promise<DriveDB> {
  const keyFile = drive.byName('zj-card-key.json')[0];
  const key = await importDataKey(JSON.parse(keyFile.content).key);
  const env = parseEnvelope(drive.byName('zj-card-private-sync.json')[0].content);
  expect(env).not.toBeNull();
  return decryptEnvelope(env!, key);
}

describe('useDriveSync migration to random key (v3)', () => {
  let drive: FakeDrive;

  beforeEach(() => {
    localStorage.clear();
    drive = new FakeDrive();
    vi.stubGlobal('fetch', drive.fetch);
    useCardStore.setState({ cards: [], syncQueue: [], isInitialized: false, customMerchants: [], syncLogs: [] });
    useVaultStore.getState().reset();
    useAuthStore.setState({ user: { uid: UID, email: EMAIL, displayName: 'T', driveToken: 'token' }, loading: false });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('migrates an existing user without losing cards, then cleans up on the next session', async () => {
    const cards = [card('1', 100), card('2', 200), card('3', 500)];
    const legacy = await encryptDB(legacyDB(cards), EMAIL);
    drive.add('zj-card-private-sync.json', 'appDataFolder', legacy);
    drive.add('zj-card-sync.json', 'drive', legacy);

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(false);
    // 金鑰檔已建立在隱藏資料夾
    expect(drive.byName('zj-card-key.json')).toHaveLength(1);
    expect(drive.byName('zj-card-key.json')[0].space).toBe('appDataFolder');
    // 雲端資料已改為 v3 且卡片完整
    const db = await readV3(drive);
    expect(db.cards.map((c) => c.id).sort()).toEqual(['1', '2', '3']);
    expect(db.cards.find((c) => c.id === '2')?.secondaryBarcode).toBe('PIN2');
    // 舊版金鑰再也解不開
    expect(drive.byName('zj-card-private-sync.json')[0].content).not.toContain('1234');
    // 畫面上的卡片完整
    expect(useCardStore.getState().cards.map((c) => c.id).sort()).toEqual(['1', '2', '3']);
    // 安全網：根目錄舊檔與舊版本先保留
    expect(drive.byName('zj-card-sync.json')).toHaveLength(1);
    expect(drive.byName('zj-card-private-sync.json')[0].revisions.length).toBeGreaterThan(1);
    // 本機快取已改用新格式加密
    // persist 的寫入是非同步加密，CI 較慢時需等它完成
    await vi.waitFor(() => {
      expect(localStorage.getItem('sgcm-cards-v1')?.startsWith('v3.')).toBe(true);
    });

    // 保留期內再次啟動：舊資料仍保留
    useCardStore.setState({ isInitialized: false });
    await runSession();
    expect(drive.byName('zj-card-sync.json')).toHaveLength(1);

    // 保留期過後啟動：清除舊資料，卡片仍完整
    localStorage.setItem('zj-legacy-cleanup-pending', String(Date.now() - 8 * 24 * 60 * 60 * 1000));
    useCardStore.setState({ isInitialized: false });
    await runSession();
    expect(useAuthStore.getState().syncError).toBe(false);
    expect(drive.byName('zj-card-sync.json')).toHaveLength(0);
    expect(drive.byName('zj-card-private-sync.json')[0].revisions).toHaveLength(1);
    expect((await readV3(drive)).cards).toHaveLength(3);
    expect(useCardStore.getState().cards).toHaveLength(3);
  });

  it('keeps cards that only exist in the local cache during migration', async () => {
    drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptDB(legacyDB([card('1', 100)]), EMAIL));
    // 舊版本機快取 (以 UID 加密) 中有一張雲端沒有的卡片
    const { encryptText } = await import('@/lib/crypto');
    const localState = JSON.stringify({ state: { cards: [{ ...card('9', 50), isSynced: true }], customMerchants: [] }, version: 0 });
    localStorage.setItem('sgcm-cards-v1', await encryptText(localState, UID));

    await runSession();

    const ids = (await readV3(drive)).cards.map((c) => c.id).sort();
    expect(ids).toEqual(['1', '9']);
  });

  it('migrates legacy data that only exists in the visible root file', async () => {
    drive.add('zj-card-private-sync.json', 'appDataFolder', '');
    drive.add('zj-card-sync.json', 'drive', await encryptDB(legacyDB([card('5', 300)]), UID));

    await runSession();

    expect((await readV3(drive)).cards.map((c) => c.id)).toEqual(['5']);
  });

  it('never overwrites cloud data it cannot decrypt', async () => {
    const foreign = await encryptDB(legacyDB([card('1', 100)]), 'someone-else@example.com');
    const id = drive.add('zj-card-private-sync.json', 'appDataFolder', foreign);
    useCardStore.setState({ cards: [{ ...card('7', 10), isSynced: false } as any], syncQueue: ['7'] });

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(true);
    expect(drive.files.get(id)!.content).toBe(foreign);
    expect(drive.writes).toBe(0);
  });

  it('still shows cards from the old local cache when cloud sync fails', async () => {
    const foreign = await encryptDB(legacyDB([card('1', 100)]), 'someone-else@example.com');
    drive.add('zj-card-private-sync.json', 'appDataFolder', foreign);
    const { encryptText } = await import('@/lib/crypto');
    const localState = JSON.stringify({ state: { cards: [{ ...card('4', 40), isSynced: true }, { ...card('6', 60), isSynced: true }], customMerchants: [] }, version: 0 });
    localStorage.setItem('sgcm-cards-v1', await encryptText(localState, UID));

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(true);
    expect(useCardStore.getState().cards.map((c) => c.id).sort()).toEqual(['4', '6']);
    expect(drive.writes).toBe(0);
  });

  it('starts a brand-new user with an encrypted empty file', async () => {
    await runSession();
    expect(useAuthStore.getState().syncError).toBe(false);
    expect((await readV3(drive)).cards).toEqual([]);
    expect(drive.byName('zj-card-sync.json')).toHaveLength(0);
  });

  it('syncs a newly added card with the new key', async () => {
    drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptDB(legacyDB([card('1', 100)]), EMAIL));
    await runSession();

    useCardStore.setState({ isInitialized: false });
    container = document.createElement('div');
    root = createRoot(container);
    await act(async () => { root!.render(<Harness />); });
    for (let i = 0; i < 200 && !useAuthStore.getState().lastSync; i++) {
      await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    }
    await act(async () => { useCardStore.getState().addCard({ ...card('2', 200), isSynced: false } as any); });
    for (let i = 0; i < 200 && useCardStore.getState().syncQueue.length > 0; i++) {
      await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    }
    act(() => root!.unmount());
    root = null;

    expect((await readV3(drive)).cards.map((c) => c.id).sort()).toEqual(['1', '2']);
  });
  it('recovers when the data was encrypted with a second key file (two devices upgraded at once)', async () => {
    const { encryptEnvelope, generateRawKey } = await import('@/lib/vault');
    const k1 = generateRawKey();
    const k2 = generateRawKey();
    drive.add('zj-card-key.json', 'appDataFolder', JSON.stringify({ v: 1, key: k1 }));
    drive.add('zj-card-key.json', 'appDataFolder', JSON.stringify({ v: 1, key: k2 }));
    drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptEnvelope(legacyDB([card('1', 100), card('2', 200)]), await importDataKey(k2)));

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(false);
    expect(useCardStore.getState().cards.map((c) => c.id).sort()).toEqual(['1', '2']);
    // 已改用最早的金鑰重新加密
    expect((await readV3(drive)).cards).toHaveLength(2);
  });

  it('recovers cards from the root file when the new-format data cannot be decrypted', async () => {
    const { encryptEnvelope, generateRawKey } = await import('@/lib/vault');
    drive.add('zj-card-key.json', 'appDataFolder', JSON.stringify({ v: 1, key: generateRawKey() }));
    const lostKey = await importDataKey(generateRawKey());
    drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptEnvelope(legacyDB([]), lostKey));
    drive.add('zj-card-sync.json', 'drive', await encryptDB(legacyDB([card('1', 100), card('3', 300)]), EMAIL));

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(false);
    expect(useCardStore.getState().cards.map((c) => c.id).sort()).toEqual(['1', '3']);
    expect((await readV3(drive)).cards.map((c) => c.id).sort()).toEqual(['1', '3']);
    // 根目錄舊檔仍保留
    expect(drive.byName('zj-card-sync.json')).toHaveLength(1);
  });

  it('recovers cards from an older revision of the hidden file', async () => {
    const { encryptEnvelope, generateRawKey } = await import('@/lib/vault');
    drive.add('zj-card-key.json', 'appDataFolder', JSON.stringify({ v: 1, key: generateRawKey() }));
    const id = drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptDB(legacyDB([card('8', 80)]), EMAIL));
    // 之後被一把已遺失的金鑰覆寫
    const f = drive.files.get(id)!;
    f.content = await encryptEnvelope(legacyDB([]), await importDataKey(generateRawKey()));
    f.revisions.push('r99');
    f.revContent.set('r99', f.content);

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(false);
    expect(useCardStore.getState().cards.map((c) => c.id)).toEqual(['8']);
  });

  it('merges cards that only exist in the root file during migration', async () => {
    drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptDB(legacyDB([card('1', 100)]), EMAIL));
    drive.add('zj-card-sync.json', 'drive', await encryptDB(legacyDB([card('1', 100), card('2', 200)]), EMAIL));

    await runSession();

    expect((await readV3(drive)).cards.map((c) => c.id).sort()).toEqual(['1', '2']);
  });

  it('still shows the root file cards when the hidden folder cannot be reached', async () => {
    drive.add('zj-card-key.json', 'appDataFolder', JSON.stringify({ v: 1, key: 'x' }));
    drive.add('zj-card-sync.json', 'drive', await encryptDB(legacyDB([card('5', 500)]), EMAIL));
    drive.failKeyRead = true;

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(true);
    expect(useCardStore.getState().cards.map((c) => c.id)).toEqual(['5']);
    expect(drive.writes).toBe(0);
  });
  it('recovers from the root file when the old hidden file cannot be decrypted', async () => {
    drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptDB(legacyDB([card('1', 100)]), 'someone-else@example.com'));
    drive.add('zj-card-sync.json', 'drive', await encryptDB(legacyDB([card('2', 200), card('3', 300)]), EMAIL));

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(false);
    expect(useCardStore.getState().cards.map((c) => c.id).sort()).toEqual(['2', '3']);
    expect((await readV3(drive)).cards.map((c) => c.id).sort()).toEqual(['2', '3']);
  });
  it('logs the Google error reason when creating the key file fails', async () => {
    drive.add('zj-card-private-sync.json', 'appDataFolder', await encryptDB(legacyDB([card('1', 100)]), EMAIL));
    drive.add('zj-card-sync.json', 'drive', await encryptDB(legacyDB([card('1', 100)]), EMAIL));
    drive.failCreate = true;

    await runSession();

    expect(useAuthStore.getState().syncError).toBe(true);
    expect(useCardStore.getState().syncLogs.join('\n')).toContain('storageQuotaExceeded');
    expect(useCardStore.getState().cards.map((c) => c.id)).toEqual(['1']);
    expect(drive.writes).toBe(0);
  });
});
