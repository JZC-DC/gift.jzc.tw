import type { DriveCard } from "./driveFile";

type LocalCard = DriveCard & { isSynced?: boolean };

/**
 * 合併雲端與本機卡片
 * - 一般同步：以雲端為準，只保留本機尚未同步的變更。
 * - 遷移 (migrating)：保守合併，雲端與本機任一邊有的卡片都保留，
 *   避免舊版程式覆寫雲端檔案時，只存在本機快取的卡片遺失。
 *   同一張卡片兩邊都有時，本機未同步的版本優先，其餘以雲端為準。
 */
export function mergeCards(cloud: DriveCard[], local: LocalCard[], migrating: boolean): LocalCard[] {
  const map = new Map<string, LocalCard>();
  cloud.forEach((c) => map.set(c.id, { ...c, isSynced: true }));
  local.forEach((c) => {
    const unsynced = c.isSynced === false;
    if (unsynced || (migrating && !map.has(c.id))) map.set(c.id, c);
  });
  return Array.from(map.values());
}
