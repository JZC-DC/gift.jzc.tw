/**
 * 搶先測試名單 (v2.44.0)
 * 名單放在伺服器的環境變數 EARLY_ACCESS_EMAILS (Google 信箱，多個用逗號分隔)，沒設定就是沒有人。
 * 程式碼是公開的，信箱不要寫進來；名單也不會送到瀏覽器，瀏覽器只會收到「是／否」。
 * 只用來決定畫面上顯示哪些功能，不能拿來保護機密資料。
 */
export function isEarlyAccess(
  email: string | null | undefined,
  list: string | undefined = process.env.EARLY_ACCESS_EMAILS
): boolean {
  const me = email?.trim().toLowerCase();
  if (!me || !list) return false;
  return list.split(",").some((e) => e.trim().toLowerCase() === me);
}
