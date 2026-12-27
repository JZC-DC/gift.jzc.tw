<div align="center">

# 💎 ZJ Card 奇蹟卡
### 實體禮物卡，一掃變成雲端卡包
*Turn physical 7-11 gift cards into an encrypted cloud wallet. FamilyMart coming soon.*

**🌐 官網與立即使用：[gift.jzc.tw](https://gift.jzc.tw)** ・ [股東紀念品禮物卡轉雲端教學](https://gift.jzc.tw/shareholder-gift-cards)

[![CI/CD Build](https://github.com/JZC-DC/gift.jzc.tw/actions/workflows/ci.yml/badge.svg)](https://github.com/JZC-DC/gift.jzc.tw/actions/workflows/ci.yml)
[![Security: CodeQL](https://github.com/JZC-DC/gift.jzc.tw/actions/workflows/codeql-analysis.yml/badge.svg)](https://github.com/JZC-DC/gift.jzc.tw/actions/workflows/codeql-analysis.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/JZC-DC/gift.jzc.tw/badge)](https://securityscorecards.dev/viewer/?uri=github.com/JZC-DC/gift.jzc.tw)

<br />

### 💖 贊助開發者 (Support)
本專案為 **非營利性質的公益開發**，旨在提供免費且安全的工具。<br />
維護伺服器與持續開發仍需一定的成本，非常需要大家的支持與鼓勵！

<br />

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/jzc0220)

</div>

---

## 📖 專案簡介 (Introduction)
**ZJ Card（奇蹟卡）** 是免費的實體禮物卡雲端卡包網頁 App（PWA）。用手機相機掃描 **7-11 禮物卡**背面的條碼（**全家禮物卡**即將開放），就能把卡號、密碼與餘額存到手機，結帳時直接出示條碼；資料經 AES-256-GCM 加密後同步到你自己的 Google Drive。股東會紀念品領到一疊禮物卡，也能一次批量轉成雲端版本。

> [!IMPORTANT]
> **隱私第一 (Privacy First)**：所有敏感數據在同步前均經過 Web Crypto API 本地加密。每位使用者擁有專屬的隨機 AES-256 金鑰，存放於只有本程式能存取的 Google Drive 隱藏應用程式資料夾，開發者不經手任何資料與金鑰。

## ✨ 核心特色 (Key Features)

- 📷 **掃描條碼自動建卡**：支援 7-11 禮物卡，卡號與密碼一次讀取；全家禮物卡即將開放。
- 🗂️ **批量掃描**：選好商家與面額後一張接一張掃，適合股東紀念品、年節禮品。
- 💰 **餘額管理**：面額快選 35 / 50 / 100 / 200，點金額即可更新；首頁顯示張數與總餘額，可依商家切換。
- 🔍 **結帳全螢幕條碼**：點一下放大，店員好掃。
- ☁️ **Google Drive 加密同步**：換手機登入就回來，資料存在你自己的 Drive。
- 🗑️ **回收桶**：誤刪可還原，餘額歸零時提醒移除。
- 📱 **PWA**：免下載，可加入手機主畫面。
- 🛡️ **資安硬化**：CSP 等安全標頭、CodeQL、OpenSSF Scorecard、Sigstore 簽署發行。

## 🌐 官網與 SEO / GEO
- 首頁 `/` 對未登入訪客顯示官網（伺服器端渲染），已登入直接進入卡包。
- `/shareholder-gift-cards`：股東紀念品禮物卡轉雲端教學。
- 結構化資料（WebApplication、FAQPage、HowTo、Article）、`sitemap.xml`、`robots.txt` 與給 AI 讀的 [`llms.txt`](https://gift.jzc.tw/llms.txt)。

## 🛠️ 技術棧 (Tech Stack)

| 類別 | 選擇 |
| :--- | :--- |
| **Framework** | ![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js) |
| **State** | ![Zustand](https://img.shields.io/badge/Zustand-latest-brown?style=flat-square) |
| **Security** | ![NextAuth](https://img.shields.io/badge/Next--Auth-v5-blue?style=flat-square) |
| **Styling** | ![Tailwind CSS](https://img.shields.io/badge/Tailwind--CSS-v4-38B2AC?style=flat-square&logo=tailwind-css) |
| **Testing** | ![Vitest](https://img.shields.io/badge/Vitest-latest-yellow?style=flat-square&logo=vitest) |

## 🚀 快速開始 (Getting Started)

```bash
# 安裝相依套件
npm install

# 啟動開發伺服器
npm run dev
```

## 🤝 貢獻與安全 (Security & Contributing)
發現漏洞或有新想法？請參閱我們的 [SECURITY.md](SECURITY.md) 了解漏洞回報流程。

## 🔐 簽署與驗證 (Signing & Verification)

本專案的所有版本發行均透過 [Sigstore Cosign](https://github.com/sigstore/cosign) 進行加密簽署。您可以透過以下指令驗證下載的成品：

```bash
# 下載 .tar.gz, .sig 與 .pem 檔案後
cosign verify-blob source.tar.gz \
  --signature source.tar.gz.sig \
  --certificate source.tar.gz.pem \
  --certificate-identity-regexp "https://github.com/JZC-DC/gift.jzc.tw/.github/workflows/release.yml@refs/tags/v.*" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com"
```

## 💬 聯繫與回饋 (Feedback)
如果您有任何功能許願、建議或發現錯誤，歡迎加入我們的 LINE 官方帳號與我們聯絡：

- **LINE 官方帳號**：[點擊加入好友](https://line.me/R/ti/p/@300dqnfz) (或搜尋 `@300dqnfz`)

## ⚠️ 版權聲明 (Legal Notice)
本專案的原始碼以 **MIT License** 授權開源。然而，**"ZJ Card" 品牌名稱、專案標誌 (Logo) 以及 UI/UX 視覺設計**之相關智慧財產權，皆歸原作者 ([JZC Design](https://dc.jzc.tw)) 所有。

- 您可以自由分叉 (Fork) 並修改程式碼供個人或非商業使用。
- **未經正式授權，禁止將本專案之標誌、品牌名稱或視覺設計用於任何商業行為、營利目的或誤導性的衍生專案。**

---
<div align="center">
Made with ❤️ by JZC Design
</div>
