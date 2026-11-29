import { describe, it, expect } from 'vitest';
import { mergeCards } from './mergeCards';
import type { DriveCard } from './driveFile';

const card = (id: string, amount = 100): DriveCard => ({
  id, merchant: '7-11', name: '7-11 商品卡', barcode: id.padStart(16, '0'), secondaryBarcode: null,
  amount, createdAt: 1, deletedAt: null, status: 'Active',
});

describe('mergeCards', () => {
  it('keeps cloud as source of truth during normal sync', () => {
    const merged = mergeCards([card('a')], [{ ...card('b'), isSynced: true }], false);
    expect(merged.map((c) => c.id)).toEqual(['a']);
  });

  it('keeps unsynced local changes during normal sync', () => {
    const merged = mergeCards([card('a', 100)], [{ ...card('a', 50), isSynced: false }, { ...card('c'), isSynced: false }], false);
    expect(merged.find((c) => c.id === 'a')?.amount).toBe(50);
    expect(merged.map((c) => c.id).sort()).toEqual(['a', 'c']);
  });

  it('never drops a card that exists only on this device during migration', () => {
    const merged = mergeCards([card('a')], [{ ...card('a'), isSynced: true }, { ...card('b'), isSynced: true }], true);
    expect(merged.map((c) => c.id).sort()).toEqual(['a', 'b']);
  });

  it('keeps every cloud card during migration even with an empty local cache', () => {
    const cloud = [card('a'), card('b'), card('c')];
    expect(mergeCards(cloud, [], true)).toHaveLength(3);
  });
});
