# be-registratie 接手紀錄

## 專案身分與分層（R130）

- **專案代號 / Slug**：`be-registratie`
- **顯示名稱**：BE Regional Stamp Duty（中文：比利時三大區買房登記稅）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="BE"`（Belgium）
- **版本標記**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調純文字 `v001 · Beta · by TaiOne`）
- **適用語系**：Beta 期採雙語 `[nl, en]`（首選不支援一律回退 `en`）；`#language` 收折於「？」彈窗頂端（R127）；`tools/directory-names.json` 已填齊全部 18 語系名稱並註明適用地區（Belgium）。
- **法規常數（`calc.js` `LAW_META`）**：`region: 'BE'`、`taxYear: '2025-2026'`、`effectiveFrom: '2025-01-01'`、`reviewDue: '2027-01-01'`、`authority: 'Vlaamse Belastingdienst (VLABEL) · Bruxelles Fiscalité · SPW Finances'`。
- **發布狀態**：已完成本機完整驗收與乾淨 `main` 提交，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（嚴禁各開發對話各自 `gh repo create` 或等待冷卻）。

## 驗收與評審團 2.1 紀錄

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
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs be-registratie --sync --queue` 投遞至 `webApps` 待合批收錄。
