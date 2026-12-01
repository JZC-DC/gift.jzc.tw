// v2.37.3 把 zxing 的 wasm 檔複製到 public/，由本站提供 (不從外部 CDN 下載，符合 CSP)。
// 每次 build / dev 前執行，確保 wasm 與安裝的 zxing-wasm 版本一致。
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
mkdirSync("public", { recursive: true });
copyFileSync(require.resolve("zxing-wasm/reader/zxing_reader.wasm"), "public/zxing_reader.wasm");
console.log("[zxing] public/zxing_reader.wasm 已更新");
