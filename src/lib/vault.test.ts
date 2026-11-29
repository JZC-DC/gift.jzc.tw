import { describe, it, expect } from 'vitest';
import {
  generateRawKey,
  importDataKey,
  encryptEnvelope,
  decryptEnvelope,
  parseEnvelope,
  encryptLocal,
  decryptLocal,
  isLocalEncrypted,
} from './vault';
import { encryptDB } from './crypto';
import { decryptLegacyDB, type DriveDB } from './driveFile';

const sampleDB = (): DriveDB => ({
  version: 1,
  lastModified: 1700000000000,
  cards: [
    {
      id: 'c1',
      merchant: '7-11',
      name: '7-11 商品卡',
      barcode: '1234567890123456',
      secondaryBarcode: 'ABCD1234',
      amount: 100,
      createdAt: 1700000000000,
      deletedAt: null,
      status: 'Active',
    },
  ],
  customMerchants: [],
});

describe('Random data key (vault.ts)', () => {
  it('generates a different 256-bit key every time', () => {
    const a = generateRawKey();
    const b = generateRawKey();
    expect(a).not.toBe(b);
    expect(atob(a)).toHaveLength(32);
  });

  it('round-trips data through an envelope', async () => {
    const key = await importDataKey(generateRawKey());
    const text = await encryptEnvelope(sampleDB(), key);
    expect(text).not.toContain('1234567890123456');

    const envelope = parseEnvelope(text);
    expect(envelope).not.toBeNull();
    expect(await decryptEnvelope(envelope!, key)).toEqual(sampleDB());
  });

  it('cannot be decrypted with another key', async () => {
    const key = await importDataKey(generateRawKey());
    const other = await importDataKey(generateRawKey());
    const envelope = parseEnvelope(await encryptEnvelope(sampleDB(), key))!;
    await expect(decryptEnvelope(envelope, other)).rejects.toThrow();
  });

  it('is never mistaken for legacy data', async () => {
    const key = await importDataKey(generateRawKey());
    const text = await encryptEnvelope(sampleDB(), key);
    await expect(decryptLegacyDB(text, 'test-user@example.com')).rejects.toThrow();
  });

  it('imports the key as non-extractable', async () => {
    const key = await importDataKey(generateRawKey());
    expect(key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', key)).rejects.toThrow();
  });

  it('rejects malformed keys', async () => {
    await expect(importDataKey(btoa('short'))).rejects.toThrow();
  });

  it('encrypts the local cache with a version prefix', async () => {
    const key = await importDataKey(generateRawKey());
    const enc = await encryptLocal('{"state":{}}', key);
    expect(isLocalEncrypted(enc)).toBe(true);
    expect(await decryptLocal(enc, key)).toBe('{"state":{}}');
  });

  it('distinguishes envelopes from legacy content', () => {
    expect(parseEnvelope('')).toBeNull();
    expect(parseEnvelope('abc.def')).toBeNull();
    expect(parseEnvelope(JSON.stringify(sampleDB()))).toBeNull();
    expect(parseEnvelope('{not json')).toBeNull();
  });
});

describe('Legacy migration (driveFile.decryptLegacyDB)', () => {
  const email = 'test-user@example.com';

  it('reads data encrypted with the old email key', async () => {
    const legacy = await encryptDB(sampleDB(), email);
    expect(await decryptLegacyDB(legacy, email)).toEqual(sampleDB());
  });

  it('falls back to the old UID key', async () => {
    const legacy = await encryptDB(sampleDB(), 'google-uid-123');
    expect(await decryptLegacyDB(legacy, email, 'google-uid-123')).toEqual(sampleDB());
  });

  it('throws instead of returning empty data when nothing can decrypt it', async () => {
    const legacy = await encryptDB(sampleDB(), 'someone-else@example.com');
    await expect(decryptLegacyDB(legacy, email, 'google-uid-123')).rejects.toThrow();
  });

  it('treats an empty file as a new account', async () => {
    const db = await decryptLegacyDB('', email);
    expect(db.cards).toEqual([]);
  });

  it('reads plaintext JSON', async () => {
    expect(await decryptLegacyDB(JSON.stringify(sampleDB()), email)).toEqual(sampleDB());
  });
});
