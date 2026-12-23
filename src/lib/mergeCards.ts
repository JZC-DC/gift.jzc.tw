import type { DriveCard } from "./driveFile";

export type LocalCard = DriveCard & { isSynced?: boolean };

const FIELDS = ["merchant", "name", "barcode", "secondaryBarcode", "amount", "createdAt", "deletedAt", "status", "updatedAt"] as const;

function sameContent(a: DriveCard, b: DriveCard): boolean {
  return FIELDS.every((f) => (a[f] ?? null) === (b[f] ?? null));
}

/**
 * 合併雲端與本機卡片
 * - 一般同步：以雲端為準，只保留本機尚未同步的變更；雲端有更新的修改時以雲端為準。
 * - 遷移 (migrating)：保守合併，雲端與本機任一邊有的卡片都保留，
 *   避免舊版程式覆寫雲端檔案時，只存在本機快取的卡片遺失。
 *   同一張卡片兩邊都有時，本機未同步的版本優先，其餘以雲端為準。
 * - deletedIds：在本機永久刪除、尚未傳到雲端的卡片，不會再出現。
 *
 * 與雲端內容相同的卡片會標記為已同步，因此上傳完成後再合併一次，就能知道還有哪些變更沒傳上去。
 */
export function mergeCards(cloud: DriveCard[], local: LocalCard[], migrating: boolean, deletedIds: string[] = []): LocalCard[] {
  const deleted = new Set(deletedIds);
  const map = new Map<string, LocalCard>();
  cloud.forEach((c) => { if (!deleted.has(c.id)) map.set(c.id, { ...c, isSynced: true }); });
  local.forEach((c) => {
    if (deleted.has(c.id)) return;
    const inCloud = map.get(c.id);
    if (!inCloud) {
      if (c.isSynced === false || migrating) map.set(c.id, c);
      return;
    }
    if (c.isSynced !== false || sameContent(c, inCloud)) return;
    if ((inCloud.updatedAt ?? 0) > (c.updatedAt ?? 0)) return;
    map.set(c.id, c);
  });
  return Array.from(map.values());
}
