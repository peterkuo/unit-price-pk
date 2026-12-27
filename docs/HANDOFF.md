# 專案交接

## 狀態總覽

- **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**
- **目前版號**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta`）
- **專案路徑**：`C:\projects\webApp\unit-price-pk`（獨立 Git 儲存庫，分支 `main`，尚無遠端 `origin`）
- **預定公開網址**：`https://peterkuo.github.io/unit-price-pk/`（GitHub 儲存庫 `<owner>/unit-price-pk`，公開，Pages 來源 `main` 根目錄）
- **分類與地區標記**：`(C) 可泛化工具`（不設 `data-region`）

## 目標與使用情境

- Top 100 #015｜財務投資與消費理財，對標 Unit Price Comparison / ShopSavvy。
- 同屏比較 2–6 件商品價格與規格，自動換算容量（`ml`/`L`/`fl oz`/`pt`/`gal`）、重量（`g`/`kg`/`mg`/`oz`/`lb`/`台斤 600g`）、數量／抽數（`個/抽`、`10入`、`打(12)`、`100入`）、包數乘數與 7 種常見促銷，直接標示 `#1 最划算`／`#1 並列` 冠軍與相對長條／省幅。
- 目標裝置：全裝置（手機優先單手直覺、桌面寬螢幕 3 欄卡片、平板橫直向自適應），零外部 CDN、無後端、免登入、零廣告、斷網可用。

## 施工前查核與適用規範

- 查核日期：`2026-12-26`
- 已讀規範：`C:\projects\webApp\AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`docs/TASTE.md`、`languages.md`、`legal.md`。
- 新建專案由 `webapp-kit/tools/common.mjs` 範本建立並保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md` 規則快照。
- 遵循 **新 App 首發 GH 單線解耦規範**：本對話**未執行** `gh repo create`、**未空等** `gh-throttle.mjs` 冷卻、**未推送** GitHub、**未修改** `webApps` 公開清單。

## 檔案分工、資料保存、版本與快取機制

- `index.html`：語意化主畫面、`v001 · Beta`、`by TaiOne`、`?` 說明對話框與 `#feedback`／`LICENSE`／歷史版本區塊。
- `style.css`：無印紙感極簡配色（`#f5f3ec`／`#fffef9`／`#2c5e4a`），`tabular-nums`、安全區 `--top-gap`、≥16px 輸入字級、≥44px 觸控區、RTL CSS 邏輯屬性。
- `calc.js`：純計算引擎（單位換算、7 種促銷、並列冠軍判定、動態一致小數位數、備份與狀態消毒），支援瀏覽器與 Node 單元測試。
- `app.js`：就地更新 UI（輸入不失焦）、預設鮮奶範例、3 組情境範例、本機比價紀錄（上限 50 筆）、一鍵 JSON 匯出／匯入、復原 Undo、Web Share／剪貼簿分享。
- `locales.js`：完整 **18 語系**（含範本通用鍵與產品專屬鍵）。
- `site.js`：手動／瀏覽器更新隔離與 GoatCounter 統計（僅限 `https://peterkuo.github.io/unit-price-pk/` 及其 `index.html`，固定 `/unit-price-pk/`）。
- `sw.js`、`download.js`、`versions.js`、`history/index.json`：離線快取隔離（`manual` vs `browser`）、`Ctrl+S`/`⌘S` 與單檔下載、歷史版本按需讀取（首版 `[]`）。
- `localStorage` 鍵：`unit-price-pk.language`、`unit-price-pk.state`、`unit-price-pk.snapshots`（皆僅用 `getItem`/`setItem`/`removeItem`）。

## 單檔離線版產生與驗收、授權和素材來源

- 單檔產生：`node tools/prepare-preview.mjs`（重建 `offline.html`，內含完整 MIT `LICENSE`、內聯 `style.css`／`locales.js`／`calc.js`／`app.js`，並僅保留精確白名單 `#feedback` 外部連結）。
- 授權與素材：詳見 [RIGHTS.md](RIGHTS.md)。`tools/icons.mjs` 原創生成 `icons/app-180.png`、`192.png`、`512.png`。

## 多語目錄名稱與兩份清單狀態

- `tools/directory-names.json`：**已填妥全 18 語系當地名稱**並通過 `validateDirectoryNames` 檢核。
- Local 測試清單 (`webApps.html`)：本輪將以 `node tools/catalog.mjs --add unit-price-pk` 與 `--refresh` 完成登記（詳見最終回報）。
- GitHub 公開 `webApps` 目錄：**待 GH 發布員單線建倉、Pages 驗收後投遞 `directory-queue` 同步**。

## 正式站瀏覽統計

- GoatCounter 共用端點：`https://taione.goatcounter.com/count`，固定路徑 `/unit-price-pk/`、標題 `unit-price-pk`，排除任何參數、輸入與離線開啟。
- 狀態：程式碼已通過 `tools/verify.mjs` 模擬測試；待正式站部署後獨立查核線上請求與後台入帳。

## 本機預覽、測試、建置及發布指令

```powershell
cd C:\projects\webApp\unit-price-pk
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

（日後正式上線由 GH 發布員單線建倉並推送 `main`、啟用 GitHub Pages、驗收正式網址並投遞 `directory-queue`。）

## 已測項目與結果、實機待測項目

- **自動化驗收（2026-12-26｜全過）**：
  - `node tools/prepare-preview.mjs`：`Preview v001`，`offline.html` 與來源一致。
  - `node --check *.js`：全部 7 支 JS 零語法錯誤。
  - `node --test tools/verify.mjs`：**20/20 PASS**（含 18 語系完整鍵、18 語 `directory-names.json` 驗證、`sw.js` 快取覆蓋、`preview.mjs` 放行清單、GoatCounter 隱私隔離、歷史封存相容、`offline.html` 白名單檢查、無孤兒互動控件與 `UnitPriceCalc` 單位換算／促銷／並列冠軍／消毒測試）。
  - `webapp-kit/tools/stability-lint.mjs unit-price-pk`：**0 error(s), 0 warn(s)**。
  - `webapp-kit/tools/stability-smoke.mjs unit-price-pk`：**5/5 gates PASS**（乾淨載入、損毀 `localStorage` 自我修復、3 視窗無溢位、離線運作、連點防呆）。
  - 無頭 Edge E2E（暫存腳本驗後已刪除）：靜態零重複 `id`、零寫死根路徑、零外部 CSS/CDN；`en`／`zh-TW`／`de`／`ar`（RTL）× `1280×800`／`390×844`／`844×390` 全數零水平溢位、零控件被遮擋（`elementFromPoint` Hit-Test 全過）、觸控高度 ≥ 40px（樣式 ≥ 44px）、輸入字級 ≥ 16px；輸入價錢保留焦點、新增至 6 停用、範例切換、促銷欄位展開、儲存紀錄與重整還原、清空與復原、`?` 說明對話框與 `#feedback` 連結、`file://` 直開 `offline.html` 全過，0 筆 `console.error` / `pageerror` / 失敗請求。
- **實機待測項目**：iPhone／iPad Safari 實際加入主畫面名稱與安全區、螢幕鍵盤彈出遮擋、Android Chrome 安裝與更新提示、Beta 轉正式版前之 5 角色黑盒假人驗貨（Persona QA）。

## 已知限制與下一步

- 目前為 `v001 · Beta` 首版，無舊歷史版本（`history/index.json` 為 `[]`）。
- 幣別切換僅更改顯示符號，不做跨國即時匯率換算（刻意維持零外連純離線）。
- 下一步：**由常駐窗口「GH 發布員」依序執行 `gh repo create`、推送 `main`、啟用 GitHub Pages、核對線上與 GoatCounter，並投遞 `directory-queue` 同步公開目錄。**

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T11:00:45.890Z
- **GitHub 儲存庫**：https://github.com/peterkuo/unit-price-pk（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/unit-price-pk/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs unit-price-pk --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
