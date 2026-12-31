# be-registratie 接手紀錄

## 專案身分與分層（R130）

- **專案代號 / Slug**：`be-registratie`
- **顯示名稱**：BE Regional Stamp Duty（中文：比利時三大區買房登記稅）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="BE"`（Belgium）
- **版本標記**：`v003 · Beta`（`version.js` 為 `v003`，頁首低調純文字 `v003 · Beta · by TaiOne`；已完成 A 軌 `calculator-kit` v1.1.0 同位取代並承接 `v003` 候選 `BE-REGISTRATIE-P3-001` 圖說修正）
- **適用語系**：Beta 期採雙語 `[nl, en]`（首選不支援一律回退 `en`）；`#language` 收折於「？」彈窗頂端（R127）；`tools/directory-names.json` 已填齊全部 18 語系名稱並註明適用地區（Belgium）。
- **法規常數（`tools/calculator-kit/descriptor.json` 單一來源 → `calc.js` `LAW_META`）**：`region: 'BE'`、`taxYear: '2025-2026'`、`effectiveFrom: '2025-01-01'`、`reviewDue: '2027-01-01'`、`authority: 'Vlaamse Belastingdienst (VLABEL) · Bruxelles Fiscalité · SPW Finances'`。
- **R0 法規依據狀態**：`docs/LAW-SPEC.md` 已通過 `check-law-spec.mjs be-registratie --require-r0-verified`（`R0-VERIFIED`，0 errors / 0 warnings）。

## v003 A 軌 `calculator-kit` 同位取代 Parity Matrix 與驗收（2027-01-01）

### Parity Matrix（零功能閹割）
| 項目 | 狀態 | 說明 |
| --- | --- | --- |
| 身分、PWA manifest (`scope/start_url: "./"`)、GitHub 倉與網址 | `preserved` | 未增改 manifest `id`，同一儲存庫 `be-registratie` 與 Pages URL |
| 三大區登記稅（VL 2%/12%、WAL 3%/12.5%、BRU 12.5% + €200k abattement / €600k 懸崖） | `preserved` | 改由 `calc-kit.js` + `calc-descriptor.js` BigInt DAG 精算，與舊引擎 `HEAD:calc.js` 零差異 |
| 選填區域減免（VL 謙遜住宅 −€1,867 / €220k / €240k 核市、BRU EPC 跳級 2/3/4） | `preserved` | 已交叉核實 `vlaanderen.be` / `be.brussels` / `notaris.be` 官方條件，預設收折不變 |
| `BE-REGISTRATIE-P1-001` 完整金額驗證與撤回輸出 | `improved` | 改以 `CalculatorKit.parseStrictInputNumber` 嚴格驗證，攔截非法格式與超過 `€ 5,000,000` 上限，撤回輸出並提示雙語訊息 |
| `BE-REGISTRATIE-P3-001` 第二住宅模式曲線圖說 | `preserved` | 承接本機未提交 `v003` 修正，`mode === 'other'` 時 `[data-text="curveSub"]` 顯示對應模式三區圖說（`en`/`nl` 雙語已實測） |
| 既有 `be-registratie.state.v1` 與 `#p=...` 分享連結 | `preserved` | 原鍵零更名、`decodeHashState` 同時支援舊版短鍵 `#p=...` 與 `calculator-kit` `#v=1&...` 格式 |
| `R130` `Date.UTC()` `>= 2027-01-01` 跨年提醒 | `preserved` | `calc.js` 保留 UTC `>=` 語意（與母版 `calendar.mjs` `checkLawReviewDue` 差異已透過 `audit.mjs submit` 回報） |

### v003 自動化與瀏覽器驗收結果
- **三方對拍（`tools/migration-audit.test.mjs`）**：**4/4 Pass**（舊 `HEAD:calc.js` × 新 `calc-kit.js`+`calc-descriptor.js` × 獨立 BigInt Oracle **1,500 組**，0 未決差異；含性質測試、變形測試、`#v=1&...` 與舊 hash 往返、4 類法定突變攔截與 v1↔v2 無損遷移／雙向回退演練）。
- **單案測試（`node --test tools/verify.mjs`）**：**20/20 Pass**（含 `offline.html` 一致性、`sw.js` 快取涵蓋 `calc-kit.js` 與 `calc-descriptor.js`、歸檔 CSP/儲存隔離、18 語目錄名、孤兒控件檢查）。
- **Fast-lane 驗收（`verify-calc-app.mjs be-registratie --require-law-spec --smoke`）**：**`ok: true`**（**14 組獨立 Oracle**、**6 項 R230 probes**、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 gates**）。
- **無頭 Chrome 雙端截圖與互動實測（R221，暫存圖置於 scratch 未入庫）**：
  - 桌機 `1280×800`：`scrollWidth=1265, clientWidth=1265`（0 溢位）、`scrollHeight=947`、`headerHeight=44px`；`€350k` 與 `€600,001`（BRU `€ 75,000.13` 懸崖黃條）精確渲染。
  - 手機 `390×844` Tab 1：`scrollWidth=390, clientWidth=390`、`scrollHeight=1091`、`headerHeight=44px`，首屏三區全可見；Tab 2：`scrollWidth=390, scrollHeight=844` 一屏收斂。
  - 實測 `P1-001`（`abc`、`5000001` 撤回並以 `€350k` 復原）、`P3-001`（`en`/`nl` 雙語第二住宅圖說）、`€230k` 選填減免（VL `€ 2,733.00`、BRU `€ 0.00`、WAL `€ 6,900.00`）與 `file://offline.html`（`ENGINE_VERSION=1.1.0`、0 錯誤／0 溢位）全過。
- **評審團 2.1 自評**：**94 / 100（0 P0、0 P1）**，含 R203 最短路徑與合規底線全綠。

## 驗收與評審團 2.1 紀錄（v001 歷史基準）

- **獨立唯讀評審團 2.1 最終分數**：**94 / 100（零 P0、零 P1）**（第 1 輪 84/100 發現 `@media print` `[hidden]` 洩漏、手機首屏截斷 Wallonia 與冗餘範例鈕等 2 項 P1 與 3 項 P2；當場全數修復並通過第 2 輪複驗達 94/100）。
- **合規底線燈號**：`R105` Pass、`R110` Pass（`#moreApps` 僅置於「？」底部）、`R099` Pass（`#resetBtn` 配 `popover="manual"` `#toastUndo`）、`R053` Pass（`#shareBtn` 附戰報＋隱私 `#p=...` hash）、`R127` Pass（雙語 `[nl, en]`、`#language` 在「？」頂端、頂列 44px）、`R130` Pass（`LAW_META`、`Date.UTC()` `reviewDue` 黃條、雙錨點免責三要素）、`R132` Pass（整數歐分精算、雙欄／雙分頁、減免預設收折、`@media print` A4 直印）。
- **自動化硬防線**：
  - `node tools/prepare-preview.mjs` → `Preview v001`（`offline.html` 同步）
  - `node --test tools/verify.mjs` → **20/20 Pass**（含 `LAW_META`、`Date.UTC()` 跨期邊界、三大區登記稅與布魯塞爾 €600,000 / €600,001 懸崖、千分位解析、18 語 `directory-names.json`、離線白名單與 SW 一致性）
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict` → **0 error(s), 0 warn(s)**
  - `node ../webapp-kit/tools/stability-smoke.mjs .` → **8/8 gates Pass**
- **實機無頭 Edge 雙端實測（已清空暫存截圖）**：
  - 桌機 `1280×800`：`scrollWidth=1265, clientWidth=1265`（0 水平溢位）、`scrollHeight=947`（`shRatio=1.18 ≤ 1.25`）、`headerHeight=44px`
  - 手機 `390×844` 分頁 1（3-Region Compare）：`scrollWidth=390, clientWidth=390`、`scrollHeight=1091`（`shRatio=1.29 ≤ 1.60`）、`headerHeight=44px`，開屏一覽買價輸入與 Flanders / Brussels / Wallonia 三區稅額
  - 手機 `390×844` 分頁 2（Curve & Rules）：`scrollWidth=390, clientWidth=390`、`scrollHeight=844`（`shRatio=1.00`）、`headerHeight=44px`

## 18 語系公開清單一句話簡介草稿（R040）

- `en`: Compare 2025–2026 Belgium property registration taxes across Flanders (2%), Brussels (12.5% with €200k abattement), and Wallonia (3%) offline.
- `zh-TW`: 離線比較比利時三大區 2025–2026 買房登記稅：佛蘭德斯（2%/12%）、布魯塞爾（12.5% 含 €200k 免稅額）與瓦隆尼亞（3%/12.5%）。
- `zh-CN`: 离线比较比利时三大区 2025–2026 买房登记税：佛兰德斯（2%/12%）、布鲁塞尔（12.5% 含 €200k 免税额）与瓦隆尼亚（3%/12.5%）。
- `ja`: ベルギー3地域（フランダース2%・ブリュッセル12.5%控除・ワロン3%）の不動産登記税（2025–2026年）をオフラインで比較試算。
- `ko`: 벨기에 3개 지역(플랑드르 2%, 브뤼셀 12.5%·€200k 공제, 왈롱 3%) 2025–2026 주택 등록세를 오프라인으로 즉시 비교합니다.
- `es`: Compara sin conexión los impuestos de registro inmobiliario en Bélgica (2025–2026): Flandes (2 %), Bruselas (12,5 % con deducción de 200 000 €) y Valonia (3 %).
- `pt`: Compare offline os impostos de registro de imóveis na Bélgica (2025–2026): Flandres (2%), Bruxelas (12,5% com abatimento de € 200 mil) e Valônia (3%).
- `fr`: Comparez hors ligne les droits d'enregistrement immobilier en Belgique (2025–2026) : Flandre (2 %), Bruxelles (12,5 % avec abattement de 200 000 €) et Wallonie (3 %).
- `de`: Vergleichen Sie offline die belgischen Immobilien-Registrierungssteuern (2025–2026): Flandern (2 %), Brüssel (12,5 % mit 200.000-€-Freibetrag) und Wallonien (3 %).
- `it`: Confronta offline le imposte di registro immobiliari in Belgio (2025–2026): Fiandre (2%), Bruxelles (12,5% con franchigia di 200.000 €) e Vallonia (3%).
- `ru`: Офлайн-сравнение налога на регистрацию жилья в Бельгии (2025–2026): Фландрия (2%), Брюссель (12,5% с вычетом €200 тыс.) и Валлония (3%).
- `tr`: Belçika'nın 3 bölgesindeki (Flandre %2, Brüksel %12,5 ve €200 bin muafiyet, Valonya %3) 2025–2026 emlak tapu vergisini çevrimdışı karşılaştırın.
- `ar`: قارن ضريبة تسجيل العقارات في مناطق بلجيكا الثلاث (2025–2026) دون إنترنت: فلاندرز (2%) وبروكسل (12.5% مع إعفاء €200 ألف) والونيا (3%).
- `hi`: बेल्जियम के तीन क्षेत्रों (फ्लैंडर्स 2%, ब्रुसेल्स 12.5% व €200k छूट, वालोनिया 3%) का 2025–2026 संपत्ति पंजीकरण कर ऑफ़लाइन तुलना करें।
- `bn`: বেলজিয়ামের তিনটি অঞ্চলে (ফ্ল্যান্ডার্স ২%, ব্রাসেলস ১২.৫% ও €200k ছাড়, ওয়ালোনিয়া ৩%) ২০২৫–২০২৬ সম্পত্তি নিবন্ধন কর অফলাইনে তুলনা করুন।
- `id`: Bandingkan pajak registrasi properti di tiga wilayah Belgia (2025–2026) secara luring: Flanders (2%), Brussels (12,5% + potongan €200rb), dan Wallonia (3%).
- `vi`: So sánh ngoại tuyến thuế trước bạ nhà đất 3 vùng của Bỉ (2025–2026): Flanders (2%), Brussels (12,5% miễn €200k) và Wallonia (3%).
- `th`: เปรียบเทียบภาษีจดทะเบียนอสังหาริมทรัพย์ 3 ภูมิภาคของเบลเยียม (2025–2026) แบบออฟไลน์: แฟลนเดอร์ส (2%) บรัสเซลส์ (12.5% ลดหย่อน €200k) และวัลโลเนีย (3%)

## 轉正（摘 Beta）待辦

- 依 `languages.md` 補齊 UI 全 18 語系翻譯並完成 `PERSONA-QA.md` 黑盒驗收。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T18:21:40.929Z
- **GitHub 儲存庫**：https://github.com/peterkuo/be-registratie（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/be-registratie/
- **發布版號**：`v003`（承接 `v001` 首發、`v002` `BE-REGISTRATIE-P1-001`、本機 `v003` 候選 `BE-REGISTRATIE-P3-001` 與 A 軌 `calculator-kit` v1.1.0 同位取代；詳見上方驗收與 Parity Matrix）。
- **公關佇列**：待本次 `git push origin main` 後透過 `publish-app.mjs be-registratie --sync --queue` 投遞至 `webApps`。
- **法規跨年備註**：`docs/LAW-SPEC.md` 與參數維持 `2025-2026` 口徑（`reviewDue: '2027-01-01'` 不順延）；佛蘭德斯已公告自 2027-01-01 起自住稅率擬調為 3%，後續請於法規跨年更新批獨立核實並新增 `2027` `ruleSet`。
