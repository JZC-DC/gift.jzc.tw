import { deleteDriveFile } from "./driveFile";
import { clearDeviceKeys } from "./keyStore";
import { clearOfflineAccess } from "./offline";

/**
 * 清除此裝置上的所有卡片快取與已記住的金鑰。
 */
export async function clearLocalData(): Promise<void> {
  localStorage.clear();
  await clearDeviceKeys();
  await clearOfflineAccess();
}

/**
 * 刪除雲端同步檔與金鑰檔 (含隱藏空間與舊版可見檔案)，並清除本機資料。
 */
export async function resetCloudData(
  token: string,
  fileIds: { visible: string | null; hidden: string | null; key: string | null }
): Promise<void> {
  if (fileIds.hidden) await deleteDriveFile(token, fileIds.hidden);
  if (fileIds.visible) await deleteDriveFile(token, fileIds.visible);
  if (fileIds.key) await deleteDriveFile(token, fileIds.key);
  await clearLocalData();
}
