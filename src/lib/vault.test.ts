import { describe, it, expect } from 'vitest';
import {
  createVault,
  unlockVault,
  changeVaultPassword,
  encryptEnvelope,
  decryptEnvelope,
  parseEnvelope,
  headerOf,
  encryptLocal,
  decryptLocal,
  isLocalV2,
  validatePassword,
  WrongPasswordError,
  PBKDF2_ITERATIONS,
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

describe('Vault v2 (vault.ts)', () => {
  const password = 'correct horse battery';

  it('rejects passwords that are too short', async () => {
    expect(validatePassword('short')).not.toBeNull();
    expect(validatePassword('longenough')).toBeNull();
    await expect(createVault('short')).rejects.toThrow();
  });

  it('round-trips data through an envelope and unlocks with the password', async () => {
    const { header, dek } = await createVault(password);
    expect(header.kdf.iter).toBe(PBKDF2_ITERATIONS);

    const text = await encryptEnvelope(sampleDB(), dek, header);
    expect(text).not.toContain('1234567890123456');

    const envelope = parseEnvelope(text);
    expect(envelope).not.toBeNull();

    const unlocked = await unlockVault(headerOf(envelope!), password);
    expect(await decryptEnvelope(envelope!, unlocked)).toEqual(sampleDB());
  });

  it('does not let the account email unlock the vault', async () => {
    const { header } = await createVault(password);
    await expect(unlockVault(header, 'test-user@example.com')).rejects.toBeInstanceOf(WrongPasswordError);
  });

  it('uses a random salt for every vault', async () => {
    const a = await createVault(password);
    const b = await createVault(password);
    expect(a.header.kdf.salt).not.toBe(b.header.kdf.salt);
    expect(a.header.wrappedKey.ct).not.toBe(b.header.wrappedKey.ct);
  });

  it('creates a non-extractable data key', async () => {
    const { dek } = await createVault(password);
    expect(dek.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', dek)).rejects.toThrow();
  });

  it('changes the password without re-encrypting the data', async () => {
    const { header, dek } = await createVault(password);
    const text = await encryptEnvelope(sampleDB(), dek, header);
    const envelope = parseEnvelope(text)!;

    await expect(changeVaultPassword(header, 'wrong password', 'new password 123')).rejects.toBeInstanceOf(WrongPasswordError);

    const newHeader = await changeVaultPassword(header, password, 'new password 123');
    await expect(unlockVault(newHeader, password)).rejects.toBeInstanceOf(WrongPasswordError);

    const unlocked = await unlockVault(newHeader, 'new password 123');
    expect(await decryptEnvelope(envelope, unlocked)).toEqual(sampleDB());
  });

  it('encrypts local cache with a v2 prefix', async () => {
    const { dek } = await createVault(password);
    const enc = await encryptLocal('{"state":{}}', dek);
    expect(isLocalV2(enc)).toBe(true);
    expect(await decryptLocal(enc, dek)).toBe('{"state":{}}');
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

  it('treats an empty file as a new account', async () => {
    const db = await decryptLegacyDB('', email);
    expect(db.cards).toEqual([]);
  });

  it('reads plaintext JSON', async () => {
    expect(await decryptLegacyDB(JSON.stringify(sampleDB()), email)).toEqual(sampleDB());
  });
});
