# unit-price-pk 專案規則

此為獨立的 GitHub Pages 純靜態 Web App（超市單價比價神機 Unit Price PK，Top 100 #015）。先讀相鄰 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序讀本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（先讀第一、二層且不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區狀態。
- 本專案屬 `languages.md` 定義的 **(C) 可泛化工具**：不標記 `data-region` 硬地區限定，支援全 18 語系 UI 與可切換幣別，並於重量單位貼心提供 `台斤(600g)` 選項。
- `version.js` 必須維持嚴格格式 `const RELEASE = 'v001';` 以相容 `prepare-preview.mjs`、`sw.js`、`history.mjs` 與 `verify.mjs`；試作期 **`Beta`** 標記於 `app.js` 顯示在頁首 `#version`（`v001 · Beta`）。
- 預覽前執行 `node tools/prepare-preview.mjs`，驗證執行 `node --test tools/verify.mjs`，預覽服務 `node tools/preview.mjs`。
- 嚴守 **新 App 首發 GH 單線解耦規範**：首次建倉、推送 GitHub、啟用 Pages 與投遞 `directory-queue` 統一交由常駐窗口「**GH 發布員**」單線處理，完成本機驗收提交、登記 Local 清單與釋放鎖即可。

## 本專案特有需求

- 零後端、零外部 CDN、零廣告、免登入，開箱即載入鮮奶跨單位＋第二件半價範例可即時體驗。
- 同屏比較 2–6 件商品，涵蓋容量（`ml`/`L`/`fl oz`/`pt`/`gal`）、重量（`g`/`kg`/`mg`/`oz`/`lb`/`台斤 600g`）、數量／抽數（`pcs`/`×10`/`dozen`/`×100`），並支援包數乘數與 7 種優惠（無優惠、買一送一、買二送一、買三送一、第二件半價、％折抵、現折金額）。
- 輸入時採就地更新計算結果（不重建輸入 DOM），確保手機鍵盤不關閉、不閃爍、游標不跳動；所有輸入框字級 ≥ `16px` 防 iOS Safari 自動放大，全互動控件觸控高度 ≥ `44px`。
- 支援本機儲存比價紀錄（上限 50 筆）與一鍵 JSON 匯出／匯入備份；`localStorage` 僅使用 `getItem`/`setItem`/`removeItem` 以相容歷史封存隔離。
- 試作期目前標記為 `v001 · Beta`；待日後打磨完成轉正前，須先通過 5 角色黑盒假人驗貨（Persona QA）。
