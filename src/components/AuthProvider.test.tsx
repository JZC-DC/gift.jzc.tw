/** 離線與登出的判斷 (v2.41.0) */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useAuthStore } from '@/store/useAuthStore';

const auth = vi.hoisted(() => ({ value: { data: null as any, status: 'loading', update: async () => {} } }));
vi.mock('next-auth/react', () => ({ useSession: () => auth.value, SessionProvider: ({ children }: any) => children }));
vi.mock('@/hooks/useDriveSync', () => ({ useDriveSync: () => {} }));
import { SessionSync } from './AuthProvider';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const KEY = 'zj-device-account';
const account = { uid: 'u1', email: 'a@example.com', displayName: 'T' };
const signedIn = { uid: 'u1', accessToken: 'tok', user: { email: account.email, name: 'T' } };

describe('SessionSync', () => {
  let root: Root;
  const render = (data: any, status: string) => {
    auth.value = { data, status, update: vi.fn(async () => {}) };
    return act(async () => { root.render(<SessionSync />); await new Promise((r) => setTimeout(r, 20)); });
  };
  const s = () => useAuthStore.getState();

  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, loading: true, offline: false });
    root = createRoot(document.createElement('div'));
  });
  afterEach(() => { act(() => root.unmount()); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('remembers the account, without the Google token', async () => {
    await render(signedIn, 'authenticated');
    expect(s().user?.driveToken).toBe('tok');
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(account);
    expect(localStorage.getItem(KEY)).not.toContain('tok');
  });

  it('passes on early access, and defaults to no', async () => {
    await render(signedIn, 'authenticated');
    expect(s().user?.earlyAccess).toBe(false);
    await render({ ...signedIn, earlyAccess: true }, 'authenticated');
    expect(s().user?.earlyAccess).toBe(true);
  });

  it('keeps early access offline, and forgets it once the server says no', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('failed'); });
    await render({ ...signedIn, earlyAccess: true }, 'authenticated');
    s().setUser(null);
    await render(null, 'unauthenticated');
    expect(s()).toMatchObject({ offline: true, user: { earlyAccess: true } });
    await render(signedIn, 'authenticated');
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(account);
  });

  it.each([
    ['the network is down', async () => { throw new TypeError('failed'); }],
    ['the server has an error', async () => new Response('{}', { status: 500 })],
    ['a Wi-Fi login page answers', async () => new Response('<html>', { status: 200 })],
  ])('stays signed in when %s', async (_, reply) => {
    localStorage.setItem(KEY, JSON.stringify(account));
    vi.stubGlobal('fetch', reply);
    await render(null, 'unauthenticated');
    expect(s()).toMatchObject({ offline: true, loading: false, user: { email: account.email, driveToken: null } });
  });

  it('signs out when the server says there is no session', async () => {
    localStorage.setItem(KEY, JSON.stringify(account));
    vi.stubGlobal('fetch', async () => new Response('null'));
    await render(null, 'unauthenticated');
    expect(s()).toMatchObject({ user: null, offline: false });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('does not open the wallet offline on a device that never signed in', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('failed'); });
    await render(null, 'unauthenticated');
    expect(s()).toMatchObject({ user: null, offline: false, loading: false });
  });

  it('opens the wallet when the session check hangs, and goes back online when it answers', async () => {
    localStorage.setItem(KEY, JSON.stringify(account));
    vi.useFakeTimers();
    auth.value = { data: null, status: 'loading', update: async () => {} };
    await act(async () => { root.render(<SessionSync />); });
    expect(s().user).toBeNull();
    await act(async () => { vi.advanceTimersByTime(2100); });
    expect(s()).toMatchObject({ offline: true, user: { email: account.email } });
    vi.useRealTimers();
    await render(signedIn, 'authenticated');
    expect(s()).toMatchObject({ offline: false, user: { driveToken: 'tok' } });
  });

  it('refreshes the session when the network comes back', async () => {
    await render(signedIn, 'authenticated');
    await act(async () => { window.dispatchEvent(new Event('offline')); });
    expect(s().offline).toBe(true);
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(signedIn)));
    await act(async () => { window.dispatchEvent(new Event('online')); await new Promise((r) => setTimeout(r, 20)); });
    expect(auth.value.update).toHaveBeenCalled();
  });
});
