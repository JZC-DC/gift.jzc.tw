/**
 * 日常同步測試 (v2.40.1)：多台裝置、上傳途中修改、關閉後補傳、永久刪除與失敗重試。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useDriveSync } from './useDriveSync';
import { useAuthStore } from '@/store/useAuthStore';
import { useCardStore } from '@/store/useCardStore';
import { useVaultStore } from '@/store/useVaultStore';
import { decryptEnvelope, encryptEnvelope, encryptLocal, generateRawKey, importDataKey, parseEnvelope } from '@/lib/vault';
import type { DriveCard } from '@/lib/driveFile';
import { FakeDrive, card, dbOf } from '@/test/fakeDrive';

// 測試環境沒有 IndexedDB，以記憶體代替裝置金鑰
const device = vi.hoisted(() => ({ key: null as CryptoKey | null }));
vi.mock('@/lib/keyStore', () => ({
  loadDeviceKey: async () => device.key,
  saveDeviceKey: async (_: string, k: CryptoKey) => { device.key = k; },
  clearDeviceKeys: async () => { device.key = null; },
}));

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const CACHE = 'sgcm-cards-v1';
const DATA_FILE = 'zj-card-private-sync.json';

function Harness() {
  useDriveSync();
  return null;
}

describe('useDriveSync daily sync', () => {
  let drive: FakeDrive;
  let key: CryptoKey;
  let root: Root | null = null;

  const store = () => useCardStore.getState();
  const wait = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
  const until = async (ok: () => boolean) => {
    for (let i = 0; i < 300 && !ok(); i++) await wait(10);
    expect(ok()).toBe(true);
  };
  const edit = (fn: () => void) => act(async () => { fn(); });

  async function open() {
    useAuthStore.setState({ lastSync: null, syncError: false, isSyncing: false });
    root = createRoot(document.createElement('div'));
    await act(async () => { root!.render(<Harness />); });
    await until(() => !!useAuthStore.getState().lastSync || useAuthStore.getState().syncError);
    await wait(30);
  }

  /** 關閉 App：記憶體清空，只留下加密的本機快取與裝置金鑰 */
  async function close() {
    act(() => root!.unmount());
    root = null;
    await wait(50);
    const cache = localStorage.getItem(CACHE);
    useCardStore.setState({ cards: [], syncQueue: [], deletedIds: [], isInitialized: false, customMerchants: [] });
    await wait(50);
    if (cache) localStorage.setItem(CACHE, cache);
    useVaultStore.getState().reset();
  }

  const settled = () => store().syncQueue.length === 0 && !store().isGlobalSyncing;
  const cloud = async (): Promise<DriveCard[]> =>
    (await decryptEnvelope(parseEnvelope(drive.byName(DATA_FILE)[0].content)!, key)).cards;
  /** 模擬另一台裝置改寫雲端 */
  const otherDevice = async (cards: DriveCard[]) => {
    drive.byName(DATA_FILE)[0].content = await encryptEnvelope(dbOf(cards), key);
  };

  beforeEach(async () => {
    localStorage.clear();
    device.key = null;
    drive = new FakeDrive();
    vi.stubGlobal('fetch', drive.fetch);
    useCardStore.setState({ cards: [], syncQueue: [], deletedIds: [], isInitialized: false, customMerchants: [], syncLogs: [] });
    useVaultStore.getState().reset();
    useAuthStore.setState({ user: { uid: 'u', email: 'a@example.com', displayName: 'T', driveToken: 'token' }, loading: false });
    const raw = generateRawKey();
    key = await importDataKey(raw);
    drive.add('zj-card-key.json', 'appDataFolder', JSON.stringify({ v: 1, key: raw }));
    drive.add(DATA_FILE, 'appDataFolder', await encryptEnvelope(dbOf([card('1', 100)]), key));
  });

  afterEach(() => {
    if (root) act(() => root!.unmount());
    root = null;
    vi.unstubAllGlobals();
  });

  it('keeps cards another device added after this one was opened', async () => {
    await open();
    await otherDevice([card('1', 100), card('2', 200)]);
    await edit(() => store().updateAmount('1', 50));
    await until(settled);

    expect((await cloud()).map((c) => [c.id, c.amount])).toEqual([['1', 50], ['2', 200]]);
    expect(store().cards.map((c) => c.id)).toEqual(['1', '2']);
  });

  it('does not bring back a card another device deleted', async () => {
    await otherDevice([card('1', 100), card('2', 200)]);
    await open();
    await otherDevice([card('1', 100)]);
    await edit(() => store().updateAmount('1', 50));
    await until(settled);

    expect((await cloud()).map((c) => c.id)).toEqual(['1']);
    expect(store().cards.map((c) => c.id)).toEqual(['1']);
  });

  it('uploads an edit made while an upload is in progress', async () => {
    await open();
    vi.stubGlobal('fetch', async (u: any, i: any) => {
      if (i?.method === 'PATCH') await new Promise((r) => setTimeout(r, 200));
      return drive.fetch(u, i);
    });
    await edit(() => store().updateAmount('1', 80));
    await wait(80);
    await edit(() => store().updateAmount('1', 20));
    await until(settled);

    expect((await cloud())[0].amount).toBe(20);
    expect(store().cards[0]).toMatchObject({ amount: 20, isSynced: true });
  });

  it('uploads unsent changes the next time the app is opened', async () => {
    await open();
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 503 }));
    await edit(() => store().updateAmount('1', 30));
    await wait(100);
    await close();
    vi.stubGlobal('fetch', drive.fetch);
    await open();
    await until(settled);

    expect((await cloud())[0].amount).toBe(30);
    expect(store().cards[0]).toMatchObject({ amount: 30, isSynced: true });
  });

  it('uploads changes left behind by a version that did not save the queue', async () => {
    device.key = key;
    localStorage.setItem(CACHE, await encryptLocal(JSON.stringify({
      state: { cards: [{ ...card('1', 100), isSynced: true }, { ...card('9', 90), isSynced: false }], customMerchants: [] }, version: 0,
    }), key));
    await open();
    await until(settled);

    expect((await cloud()).map((c) => c.id)).toEqual(['1', '9']);
  });

  it('a newer change in the cloud wins over an older unsent one', async () => {
    await open();
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 503 }));
    await edit(() => store().updateAmount('1', 30));
    await close();
    await otherDevice([{ ...card('1', 10), updatedAt: Date.now() + 1000 }]);
    vi.stubGlobal('fetch', drive.fetch);
    await open();
    await until(settled);

    expect((await cloud())[0].amount).toBe(10);
    expect(store().cards[0].amount).toBe(10);
  });

  it('permanently deleted cards stay deleted, also when deleted offline', async () => {
    await otherDevice([card('1', 100), card('2', 200), card('3', 300)]);
    await open();
    await edit(() => store().deletePermanently('1'));
    await until(settled);
    expect((await cloud()).map((c) => c.id)).toEqual(['2', '3']);

    vi.stubGlobal('fetch', async () => new Response('{}', { status: 503 }));
    await edit(() => store().deletePermanently('2'));
    await close();
    vi.stubGlobal('fetch', drive.fetch);
    await open();
    await until(settled);

    expect((await cloud()).map((c) => c.id)).toEqual(['3']);
    expect(store().cards.map((c) => c.id)).toEqual(['3']);
    expect(store().deletedIds).toEqual([]);
  });

  it('never removes a cloud card just because it is missing on this device', async () => {
    await open();
    await edit(() => useCardStore.setState({ cards: [], syncQueue: ['1'] }));
    await until(settled);

    expect((await cloud()).map((c) => c.id)).toEqual(['1']);
  });

  it('does not write when the cloud data can no longer be decrypted', async () => {
    await open();
    const foreign = await encryptEnvelope(dbOf([card('5', 500)]), await importDataKey(generateRawKey()));
    drive.byName(DATA_FILE)[0].content = foreign;
    await edit(() => store().updateAmount('1', 50));
    await until(() => useAuthStore.getState().syncError);

    expect(drive.byName(DATA_FILE)[0].content).toBe(foreign);
    expect(store().cards[0]).toMatchObject({ amount: 50, isSynced: false });
  });

  it('waits longer between retries, then recovers', async () => {
    await open();
    let calls = 0;
    vi.stubGlobal('fetch', async () => { calls++; return new Response('{}', { status: 503 }); });
    await edit(() => store().updateAmount('1', 50));
    await wait(1000);
    expect(calls).toBe(1);

    vi.stubGlobal('fetch', drive.fetch);
    await wait(1500);
    await until(settled);
    expect((await cloud())[0].amount).toBe(50);
    expect(useAuthStore.getState().syncError).toBe(false);
  });
});
