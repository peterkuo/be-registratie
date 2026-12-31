# LAW-SPEC: Belgium 2026 Real Estate Registration Duties (Registratierechten / Droits d'Enregistrement) (`be-registratie`)

## 1. Metadata & Effective Window
- **App Slug**: `be-registratie`
- **Jurisdiction**: Belgium (BE — Vlaanderen / Wallonië / Brussel)
- **Statute / Scheme**: Regional Registration Duties 2026 — Flanders (2% Sole Own Home / 12% Standard), Wallonia (3% Sole Own Home / 12.5% Standard), & Brussels (12.5% with €200,000 Abattement)
- **Active Law Window**: `2025-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: EUR (€); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Vlaamse Overheid (Vlaanderen.be) | Verkooprecht Vlaanderen — 2% Enige Eigen Woning (vanaf 1 januari 2025) & 12% Standaardtarief | https://www.vlaanderen.be/belastingen-en-begroting/vlaamse-belastingen/registratiebelasting/verkooprecht |
| S2 | Federale Overheidsdienst Financiën / Notaris.be | Registratierechten Wallonië (3% / 12,5%) & Brussel (12,5% met €200.000 Abattement) | https://www.notaris.be/wonen/kopen-en-verkopen/de-registratiebelasting |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `region` | enum | `flanders` \| `wallonia` \| `brussels` | `flanders` | Belgian region governing registration duty rates. |
| `purchasePriceEur` | number | `> 0` | `350000` | Property purchase price in EUR. |
| `isSoleOwnResidence` | boolean | `true` \| `false` | `true` | Natural person's sole owner-occupied primary residence (unlocks reduced rate or Brussels abattement). |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **Flanders**: **`2.0%`** sole own residence (2025–2026; announced rise to 3% from `2027-01-01`); **`12.0%`** standard.
2. **Wallonia**: **`3.0%`** sole own residence; **`12.5%`** standard.
3. **Brussels**: **`12.5%`**; if `isSoleOwnResidence && purchasePriceEur <= 600000`, first **`€200,000`** is exempt (*abattement* = up to `€25,000` saving).

### 3.3 Exact Calculation Algorithm
```text
if region == 'flanders':
  dutyEur = round2(purchasePriceEur * (isSoleOwnResidence ? 0.02 : 0.12))
elif region == 'wallonia':
  dutyEur = round2(purchasePriceEur * (isSoleOwnResidence ? 0.03 : 0.125))
else: # brussels
  exemptSlice = (isSoleOwnResidence and purchasePriceEur <= 600000) ? 200000 : 0
  dutyEur = round2(max(0, purchasePriceEur - exemptSlice) * 0.125)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Flanders sole own home €350,000 -> 2% = €7,000.00)**: `region=flanders, purchasePriceEur=350000, isSoleOwnResidence=true, dutyEur=7000` (S1).
2. **Case 2 (Flanders investment property €350,000 -> 12% = €42,000.00)**: `region=flanders, purchasePriceEur=350000, isSoleOwnResidence=false, dutyEur=42000` (S1).
3. **Case 3 (Wallonia sole own home €300,000 -> 3% = €9,000.00)**: `region=wallonia, purchasePriceEur=300000, isSoleOwnResidence=true, dutyEur=9000` (S2).
4. **Case 4 (Brussels sole own home €400,000 with €200k abattement -> €200k × 12.5% = €25,000.00)**: `region=brussels, purchasePriceEur=400000, isSoleOwnResidence=true, dutyEur=25000` (S2).
5. **Case 5 (Brussels investment property €400,000 -> 12.5% = €50,000.00)**: `region=brussels, purchasePriceEur=400000, isSoleOwnResidence=false, dutyEur=50000` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Belgium 2026 real estate registration duties (Flanders 2%/12%, Wallonia 3%/12.5%, Brussels 12.5% with €200k abattement) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (calc.js VL 2%/12%, WAL 3%, BRU €200k abattement/12.5%); upgraded to R0-VERIFIED. | S1, S2 |
