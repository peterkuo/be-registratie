# be-registratie 專案知識庫

> 最後壓縮日期：2026-12-28
> 本檔為 `be-registratie` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，壓縮後維持精簡）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓比利時買房族在看房當下 1 秒對比三大區（Flanders 2%、Brussels 12.5%＋€200k 減免／€600k 懸崖、Wallonia 3%）的實際登記稅差距，100% 離線本機試算、無廣告與零資料上傳。

### 🏛️ 不可動憲法原則
- **(A) 類地區限定底線**：`data-region="BE"`、`calc.js` 導出 `LAW_META`（含 `reviewDue` 跨年度低調黃條提醒，過期仍保持開放試算）、結果區與「？」雙處齊備免責三要素。
- **語系與頂列（R127）**：Beta 期維持 `[nl, en]` 雙語，首選不支援自動回退 `en`；`#language` 收折進「？」彈窗頂端，手機 `390×844` 頂列保持單行 `≤ 56px`。
- **整數分精度與例外收折（R132）**：所有金額以整數歐分運算，`priceCents + taxCents === totalAcquisitionCents`；區域性減免（Flanders 謙遜住宅 −€1,867、Brussels EPC 跳級加碼）收折於選填摺疊區，預設最常見口徑。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`（工作區最高原則）：「真人比評審團更貴。減少真人的介入」——出廠前必完成硬防線全綠與獨立唯讀評審團 2.1 雙端截圖閉環（≥ 90 分且零 P0/P1）。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **為何選擇 `[nl, en]` 而非三語加上法語 `[nl, fr, en]`**：Beta 期依「(A) 類雙語豁免」規範採 `[nl, en]`（荷語涵蓋人口多數之佛蘭德斯與布魯塞爾荷語區，英語服務布魯塞爾國際買家與跨區使用者），未來摘 `Beta` 轉正式版時會一次補齊全 18 語系（包含法語 `fr` 與德語 `de`）。
- **Brussel €600,000 懸崖精算**：布魯塞爾 €200,000 abattement（省 €25,000）設有嚴格 €600,000 買價上限；超過 €1 即全額喪失免稅額（稅額直接跳升 +€25,000），試算與圖表刻意在 €600,000 / €600,001 保留斷崖轉折點與即時黃色警示。
- **未納入費用口徑**：本工具僅計算區域登記稅（verkooprecht / droits d'enregistrement）用於既存住宅比較；公證費、抵押登記費與新建案 21% BTW/TVA 另計。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-28`｜手機 2 分頁免切頁即時比較｜Tab 1 同時呈現「買價／身分輸入」與「三大區結果卡 + 分享鈕」，Tab 2 放「€50k–€900k 曲線圖 + 區域條件對照表」，桌機 `≥ 920px` 以 CSS Grid 自動展開為左輸入右結果兩欄一屏，`@media print` 強制展開全部三區塊直出 A4 比較表。

### 踩坑與解法
- `2026-12-28`｜`verify.mjs` 孤兒控件偵測與動態 ID｜`verify.mjs` 以正規表達式檢查 `index.html` 內所有 `<button|select|input id="...">` 是否在 JS 中以 `'#id'` 或 `'id'` 字面出現；動態拼接 `'card' + code` 會被誤判為孤兒，改用 `{ VL: 'cardVL', BRU: 'cardBRU', WAL: 'cardWAL' }` 字面映射即可通過。
- `2027-01-01`｜A 軌 `calculator-kit` 換代與 R130 `reviewDue` 邊界｜母版 `calendar.mjs` 的 `checkLawReviewDue` 採當地時區且嚴格 `>`（非 UTC `>=`），與 R130 及 `verify.mjs` 斷言（`2026-12-31T23:59:59Z -> false`、`2027-01-01T00:00:00Z -> true`）不同；因此在 `calc.js` 轉接層保留 `Date.UTC()` `>=` 比較，並以 `audit.mjs submit` 回報母版差異。
- `2027-01-01`｜跨 `node:vm` realm 的 `deepStrictEqual` 與低於 €1 的 1 分捨入｜三方對拍載入 `git show HEAD:calc.js` 於 `vm.runInNewContext` 時，須以 `JSON.parse(JSON.stringify(...))` 正規化跨 realm `Object.prototype`；另當買價低於 €1（如 €0.25）時，`HALF_UP` 捨入至 1 歐分會使有效稅率高於名目稅率（如 4% > 2%），性質不變量應對 `>= €100` 斷言 `eff <= nominal`。
- `2027-01-01`｜`calc.js` 雙語格式解析與 `calculator-kit` 單格式引擎｜`descriptor.json` 依比利時口徑設 `decimal: ","`、`group: "."`；UI 層 `parseEuroInputStrict` 委派 `CalculatorKit.parseStrictInputNumber` 同時支援 `nl-BE`（`350.000,50`）與 `en`（`350,000.50`）格式，並對非法符號與超過 `€ 5,000,000` 上限一律撤回輸出（不靜默截斷）。

### 🚫 故意不做／已否決方案
- 不在主頁放置公證費與貸款試算表單，避免稀釋三大區登記稅核心對比的一屏焦點。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`｜已完成 `v003` A 軌 `calculator-kit` v1.1.0 同位取代（`calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/descriptor.json`、`tools/oracles/index.json`、`tools/batch-profile.json`、`tools/batch-probes.mjs`、`tools/migration-audit.test.mjs`），並完整承接 `BE-REGISTRATIE-P3-001` 第二住宅圖說修正；法規參數維持 2025–2026 口徑不順延 `reviewDue`（留意佛蘭德斯已公告自 2027-01-01 起擬將自住稅率調至 3%，待後續法規跨年專批查證更新）。
