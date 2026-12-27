# BE Regional Stamp Duty (`be-registratie`)

Offline-first property registration tax (*registratiebelasting / droits d'enregistrement*) comparison tool for Belgium's three regions (**2025–2026 rules**):

- **Flanders (*Vlaanderen*)**: **2%** sole & own home rate (from Jan 1, 2025) vs **12%** standard rate, plus optional modest-home reduction (**−€1,867** up to €220,000, or €240,000 in core cities / *Vlaamse Rand*).
- **Brussels-Capital (*Brussel / Bruxelles*)**: **12.5%** standard rate with **€200,000 abattement** (saving **€25,000**) for sole residences priced up to **€600,000**, plus optional PEB/EPC energy renovation bonus (+€25,000 exempt base per class jumped, minimum 2 classes).
- **Wallonia (*Wallonië / Wallonie*)**: **3%** sole & own home rate (from Jan 1, 2025, no price ceiling) vs **12.5%** standard rate.

## Features

- **100% Local & Integer-Cent Math**: All calculations run in integer euro cents (`calc.js`) with zero server uploads and zero rounding drift.
- **Interactive €50k–€900k Curve**: Visualizes the Brussels €600,000 abattement cliff against Flanders (2%) and Wallonia (3%).
- **Bilingual UI (`nl` / `en`) & A4 Print**: Language selector inside `?` dialog; `@media print` produces a clean A4 comparison summary from any tab.
- **Installable PWA + Single-File Offline HTML**: Works offline via Service Worker or portable `offline.html`.

## Local Development & Verification

```powershell
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
node tools/preview.mjs
```

## Public Directory & License

- Public directory: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)
- Source repository: `be-registratie`
- License: [MIT License](./LICENSE)
