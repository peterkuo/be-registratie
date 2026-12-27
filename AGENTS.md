# be-registratie 專案規則

此為獨立的 GitHub Pages Web App，屬 **(A) 類硬法規／硬格式地區限定 App**，適用地區代碼 **`data-region="BE"`（Belgium）**。

先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/NEW-APP-PLAYBOOK.md`、`../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 分類依據與語系規範

- **地區限定依據（(A) 類）**：綁定比利時三大區（Flanders / Brussels-Capital / Wallonia）2025–2026 不動產買賣登記稅（registratiebelasting / droits d'enregistrement）法規與門檻（荷蘭語與英語雙語介面 `[nl, en]`；首選不支援時一律回退 `en`）。
- **Beta 期豁免與轉正要求**：目前為 `v001 · Beta`，UI 維持雙語 `[nl, en]` 且 `#language` 收折於「？」彈窗頂端（R127）；`tools/directory-names.json` 已填齊全 18 語系並註明適用地區（Belgium / 比利時）。未來摘除 `Beta` 轉正式版前須補齊全 18 語系 UI 與過 `PERSONA-QA.md`。
- **法規常數與跨年度提醒（R130）**：`calc.js` 導出 `LAW_META`（`region: 'BE'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-01-01'`, `reviewDue: '2027-01-01'`）。當系統日期達或超過 `reviewDue` 時顯示低調黃色警示條並保持開放試算。

## 開發與驗證重點

- 版號用小寫 `v` 加至少三位十進位整數（目前 `v001`）。修改交付內容後執行 `node tools/prepare-preview.mjs` 建置 `offline.html`，並通過：
  - `node --test tools/verify.mjs`
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`
  - `node ../webapp-kit/tools/stability-smoke.mjs .`
- 任何時候不得擅自改寫 `docs/KNOWLEDGE.md` 第一層之願景、憲法與真人原話；討論定案、踩坑解法或收尾時依共用 `docs/KNOWLEDGE.md` 四層結構更新。
