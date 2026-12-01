/** 輸出結構化資料 (schema.org JSON-LD)，供搜尋引擎與生成式 AI 引用 */
export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // 內容為本站常數，非使用者輸入；轉義 < 防止提早結束 script 標籤
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
