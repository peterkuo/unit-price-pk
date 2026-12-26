# unit-price-pk 素材與授權

起始程式、更新隔離機制、歷史封存工具與通用翻譯框架來自本機 `webapp-kit`（MIT License）。本專案所有比價演算法、UI 樣式、SVG 線條圖示與 PNG 主畫面圖示均為原創自製，零外部 CDN、零第三方套件、零圖片字型外部素材。

TaiOne 僅作個人筆名（諧音「臺灣」），商標已查核過，不重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `webapp-kit` 範本基礎（`sw.js`、`download.js`、`versions.js`、`site.js`、`tools/*`、通用翻譯鍵） | TaiOne · MIT License | 保留著作權與授權聲明 | `LICENSE`、`offline.html` · 2026-12-26 |
| `calc.js`、`app.js`、`style.css`、`index.html`、`tools/icons.mjs` 產生之 `icons/app-*.png` | TaiOne · MIT License | 原創程式與幾何圖示，可依 MIT 再散布 | `LICENSE`、`offline.html` · 2026-12-26 |
| 內嵌線條 SVG 圖示（星形冠軍、分享、新增、儲存） | TaiOne · 原創極簡 SVG 路徑 | 隨 MIT 授權 | `index.html` · 2026-12-26 |
| 產品名稱 `Unit Price PK` / `單價比價神機` | 通用消費比價描述詞 | 發布前確認不冒充 ShopSavvy 等既有品牌 | `README.md`、`tools/directory-names.json` · 2026-12-26 |

## 歷史版本

首版 `v001 · Beta` 尚無更早的已發布歷史版本，`history/index.json` 為 `[]`。後續封存將保留完整 `LICENSE` 並隔離 `localStorage`。

## 瀏覽統計（2026-12-26）

正式站僅於 `https://peterkuo.github.io/unit-price-pk/`（及 `index.html`）連線頂層開啟時，以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計一次瀏覽。固定路徑 `/unit-price-pk/` 與標題 `unit-price-pk`，排除任何網址參數、片段、輸入商品價格、儲存紀錄或操作行為。本機預覽、離線與下載單檔皆不計數。
