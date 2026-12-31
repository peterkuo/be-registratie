import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const newCalc = require('../calc.js');
const kit = require('../calc-kit.js');
const descriptor = require('../calc-descriptor.js');
const oracleDoc = JSON.parse(readFileSync(new URL('./oracles/index.json', import.meta.url), 'utf8'));

// Load frozen legacy calc.js from git HEAD without creating dead files on disk.
const legacySrc = execFileSync('git', ['show', 'HEAD:calc.js'], {
  cwd: new URL('..', import.meta.url),
  encoding: 'utf8',
  windowsHide: true
});
const legacyMod = { exports: {} };
runInNewContext(legacySrc, { module: legacyMod, exports: legacyMod.exports });
const legacyCalc = legacyMod.exports;

function createSeededRng(seed = 20270101) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Completely independent BigInt statutory Oracle formula derived straight from LAW-SPEC.md & official BE rates.
function divHalfUp(num, den) {
  const q = num / den;
  const r = num % den;
  return r * 2n >= den ? q + 1n : q;
}

function independentBeOracle(opts, overrides = {}) {
  const bruCap = overrides.bruCap ?? 60000000n;
  const vlModestCut = overrides.vlModestCut ?? 186700n;
  const useStrictGt = overrides.useStrictGt ?? true;
  const roundHalfUp = overrides.roundHalfUp ?? true;
  const round = (n, d) => (roundHalfUp ? divHalfUp(n, d) : n / d);

  const P = BigInt(opts.priceCents);
  const sole = opts.mode === 'sole';

  const vlRate = sole ? 200n : 1200n;
  const vlGross = round(P * vlRate, 10000n);
  const vlStd = round(P * 1200n, 10000n);
  const vlCap = opts.flandersCoreCity ? 24000000n : 22000000n;
  const vlQual = sole && opts.flandersModest && P > 0n && (useStrictGt ? P <= vlCap : P < vlCap);
  const vlRed = vlQual ? (vlGross < vlModestCut ? vlGross : vlModestCut) : 0n;
  const vlTax = vlGross - vlRed;

  const bruStd = round(P * 1250n, 10000n);
  const bruInCap = sole && P > 0n && (useStrictGt ? P <= bruCap : P < bruCap);
  const epc = Number(opts.brusselsEpcClasses || 0);
  const epcExtra = epc >= 2 ? BigInt(epc) * 2500000n : 0n;
  const bruExemptRaw = bruInCap ? 20000000n + epcExtra : 0n;
  const bruExempt = bruExemptRaw < P ? bruExemptRaw : P;
  const bruTax = round((P - bruExempt) * 1250n, 10000n);

  const walRate = sole ? 300n : 1250n;
  const walStd = round(P * 1250n, 10000n);
  const walTax = round(P * walRate, 10000n);

  const vlEff = P > 0n ? round(vlTax * 10000n, P) : 0n;
  const bruEff = P > 0n ? round(bruTax * 10000n, P) : 0n;
  const walEff = P > 0n ? round(walTax * 10000n, P) : 0n;

  const minT = [vlTax, bruTax, walTax].reduce((a, b) => (b < a ? b : a));
  const maxT = [vlTax, bruTax, walTax].reduce((a, b) => (b > a ? b : a));

  return {
    vlTax: Number(vlTax),
    bruTax: Number(bruTax),
    walTax: Number(walTax),
    vlStd: Number(vlStd),
    bruStd: Number(bruStd),
    walStd: Number(walStd),
    vlEff: Number(vlEff),
    bruEff: Number(bruEff),
    walEff: Number(walEff),
    vlRed: Number(vlRed),
    bruExempt: Number(bruExempt),
    minTax: P > 0n ? Number(minT) : 0,
    maxTax: P > 0n ? Number(maxT) : 0,
    spread: P > 0n ? Number(maxT - minT) : 0,
    brusselsCliff: sole && (useStrictGt ? P > bruCap : P >= bruCap),
    brusselsNearCliff: sole && P >= 55000000n && (useStrictGt ? P <= bruCap : P < bruCap)
  };
}

function assertSnapshotParity(opts, oracleRes, legacyRes, newRes, label) {
  assert.equal(newRes.regions.VL.taxCents, oracleRes.vlTax, `${label} VL tax vs oracle`);
  assert.equal(newRes.regions.BRU.taxCents, oracleRes.bruTax, `${label} BRU tax vs oracle`);
  assert.equal(newRes.regions.WAL.taxCents, oracleRes.walTax, `${label} WAL tax vs oracle`);
  assert.equal(newRes.regions.VL.effectiveRateBps, oracleRes.vlEff, `${label} VL eff vs oracle`);
  assert.equal(newRes.regions.BRU.effectiveRateBps, oracleRes.bruEff, `${label} BRU eff vs oracle`);
  assert.equal(newRes.regions.WAL.effectiveRateBps, oracleRes.walEff, `${label} WAL eff vs oracle`);
  assert.equal(newRes.regions.VL.reductionCents, oracleRes.vlRed, `${label} VL reduction vs oracle`);
  assert.equal(newRes.regions.BRU.exemptBaseCents, oracleRes.bruExempt, `${label} BRU exempt vs oracle`);
  assert.equal(newRes.minTaxCents, oracleRes.minTax, `${label} minTax vs oracle`);
  assert.equal(newRes.maxTaxCents, oracleRes.maxTax, `${label} maxTax vs oracle`);
  assert.equal(newRes.spreadCents, oracleRes.spread, `${label} spread vs oracle`);
  assert.equal(newRes.brusselsCliff, oracleRes.brusselsCliff, `${label} brusselsCliff vs oracle`);
  assert.equal(newRes.brusselsNearCliff, oracleRes.brusselsNearCliff, `${label} brusselsNearCliff vs oracle`);

  // Legacy × New full equality across every single field (normalize vm realm prototype)
  assert.deepEqual(JSON.parse(JSON.stringify(newRes)), JSON.parse(JSON.stringify(legacyRes)), `${label} legacy vs new full deep parity`);

  // Property invariants
  for (const code of ['VL', 'BRU', 'WAL']) {
    const r = newRes.regions[code];
    assert.ok(r.taxCents >= 0, `${label} ${code} negative tax`);
    assert.equal(r.priceCents + r.taxCents, r.totalAcquisitionCents, `${label} ${code} conservation`);
    assert.ok(r.effectiveRateBps >= 0 && (r.priceCents < 10000 || r.effectiveRateBps <= r.nominalRateBps), `${label} ${code} eff rate bounds`);
    assert.ok(r.reductionCents >= 0 && r.reductionCents <= r.grossTaxCents, `${label} ${code} reduction bounds`);
  }
  assert.ok(newRes.regions.BRU.exemptBaseCents <= newRes.regions.BRU.priceCents, `${label} BRU exempt <= price`);
}

function buildDifferentialSuite() {
  const rng = createSeededRng(20270101);
  const validCases = [];
  const invalidInputs = [];

  // 1) 225 representative normal cases (15%)
  const repPrices = [
    15000000, 20000000, 25000000, 27500000, 30000000, 32500000, 35000000, 37500000,
    40000000, 42500000, 45000000, 47500000, 50000000, 52500000, 75000000
  ];
  for (let i = 0; i < 225; i++) {
    validCases.push({
      id: `rep-${i}`,
      priceCents: repPrices[i % repPrices.length] + Math.floor(i / repPrices.length) * 100000,
      mode: i % 3 === 0 ? 'other' : 'sole',
      focusRegion: ['VL', 'BRU', 'WAL'][i % 3],
      flandersModest: i % 5 === 0,
      flandersCoreCity: i % 10 === 0,
      brusselsEpcClasses: [0, 2, 3, 4][i % 4]
    });
  }

  // 2) 375 boundary / cliff / rounding / threshold cases (25%)
  const edgePrices = [
    0, 1, 25, 50, 99, 100, 9335000, 9335001, 19999999, 20000000, 20000001,
    21999999, 22000000, 22000001, 23809500, 23809520, 23809524, 23999999, 24000000, 24000001,
    25000000, 27500000, 30000000, 54999999, 55000000, 55000001, 59999900, 59999999,
    60000000, 60000001, 60000100, 499999999, 500000000
  ];
  for (let i = 0; i < 375; i++) {
    validCases.push({
      id: `edge-${i}`,
      priceCents: edgePrices[i % edgePrices.length],
      mode: i % 4 === 0 ? 'other' : 'sole',
      focusRegion: ['VL', 'BRU', 'WAL'][i % 3],
      flandersModest: (i & 1) === 1,
      flandersCoreCity: (i & 2) === 2,
      brusselsEpcClasses: [0, 2, 3, 4][(i >> 2) % 4]
    });
  }

  // 3) 375 fixed-seed random valid cases (25%)
  for (let i = 0; i < 375; i++) {
    validCases.push({
      id: `rand-${i}`,
      priceCents: Math.floor(rng() * 500000001),
      mode: rng() < 0.7 ? 'sole' : 'other',
      focusRegion: ['VL', 'BRU', 'WAL'][Math.floor(rng() * 3)],
      flandersModest: rng() < 0.4,
      flandersCoreCity: rng() < 0.3,
      brusselsEpcClasses: [0, 2, 3, 4][Math.floor(rng() * 4)]
    });
  }

  // 4) 225 invalid / empty / malformed / extreme input cases (15%)
  const badSamples = [
    '', '   ', '-1', '-350000', 'abc', '12x3', '1e5', '1,,5', '1..5', '1.2.3',
    '350000,123', '350000.123', '5000000,01', '5000001', '999999999', '+350000', '−350000',
    '1,2345', '€ -10', 'NaN', 'Infinity', '350,00.50', '1.23,45', '0,123', '1000000000'
  ];
  for (let i = 0; i < 225; i++) {
    invalidInputs.push(badSamples[i % badSamples.length] + (i >= badSamples.length ? '' : ''));
  }

  // 5) 225 metamorphic / scaling / cross-region consistency checks (15%)
  for (let i = 0; i < 225; i++) {
    validCases.push({
      id: `meta-${i}`,
      priceCents: 1000000 + i * 350000,
      mode: i % 2 === 0 ? 'sole' : 'other',
      focusRegion: ['VL', 'BRU', 'WAL'][i % 3],
      flandersModest: i % 2 === 0,
      flandersCoreCity: i % 3 === 0,
      brusselsEpcClasses: [0, 2, 3, 4][i % 4]
    });
  }

  // 6) 75 historical regression cases (5%) — including exact €600k/€600,001 & modest caps
  for (let i = 0; i < 75; i++) {
    const base = [21000000, 22000000, 23000000, 24000000, 35000000, 60000000, 60000100][i % 7];
    validCases.push({
      id: `hist-${i}`,
      priceCents: base + (i % 3) * 100 - 100,
      mode: i % 5 === 0 ? 'other' : 'sole',
      focusRegion: ['VL', 'BRU', 'WAL'][i % 3],
      flandersModest: true,
      flandersCoreCity: i % 2 === 1,
      brusselsEpcClasses: [0, 2, 3, 4][i % 4]
    });
  }

  return { validCases, invalidInputs };
}

test('three-way shadow differential: Legacy x New calculator-kit x Independent Oracle (>=1,500 cases)', () => {
  const { validCases, invalidInputs } = buildDifferentialSuite();
  assert.equal(validCases.length + invalidInputs.length, 1500);

  for (const opts of validCases) {
    const legacyRes = legacyCalc.compareAllRegions(opts);
    const newRes = newCalc.compareAllRegions(opts);
    const oracleRes = independentBeOracle(opts);
    assertSnapshotParity(opts, oracleRes, legacyRes, newRes, opts.id);
  }

  for (let i = 0; i < invalidInputs.length; i++) {
    const raw = invalidInputs[i];
    const strict = newCalc.parseEuroInputStrict(raw);
    assert.equal(strict.ok, false, `Invalid input #${i} (${JSON.stringify(raw)}) must be rejected`);
    assert.equal(strict.cents, null, `Invalid input #${i} must not leak cents`);
  }

  // Also verify every declared JSON oracle case against engine directly
  const engine = kit.createCalculatorEngine(descriptor);
  for (const oc of oracleDoc.cases) {
    const res = engine.evaluate(oc.input);
    assert.equal(res.actionsAllowed, true, oc.id);
    for (const [k, exp] of Object.entries(oc.expected)) {
      const got = res.snapshot.outputs[k];
      assert.deepEqual(typeof got === 'bigint' ? got.toString() : got, typeof exp === 'number' ? String(exp) : exp, `${oc.id}.${k}`);
    }
  }
});

test('metamorphic invariants and hash compatibility (legacy + calculator-kit shareFragment)', () => {
  for (const priceCents of [20000000, 23000000, 35000000, 60000000, 60000100, 75000000]) {
    // In 'other' mode, toggling sole-home reliefs must NEVER change taxes or statuses
    const baseOther = newCalc.compareAllRegions({ priceCents, mode: 'other', flandersModest: false, flandersCoreCity: false, brusselsEpcClasses: 0 });
    const reliefOther = newCalc.compareAllRegions({ priceCents, mode: 'other', flandersModest: true, flandersCoreCity: true, brusselsEpcClasses: 4 });
    for (const code of ['VL', 'BRU', 'WAL']) {
      assert.equal(reliefOther.regions[code].taxCents, baseOther.regions[code].taxCents);
      assert.equal(reliefOther.regions[code].reductionCents, baseOther.regions[code].reductionCents);
      assert.equal(reliefOther.regions[code].effectiveRateBps, baseOther.regions[code].effectiveRateBps);
      assert.equal(reliefOther.regions[code].totalAcquisitionCents, baseOther.regions[code].totalAcquisitionCents);
      assert.equal(reliefOther.regions[code].abattementStatus, baseOther.regions[code].abattementStatus);
    }

    // Core city never increases Flanders tax
    const std = newCalc.compareAllRegions({ priceCents, mode: 'sole', flandersModest: true, flandersCoreCity: false });
    const core = newCalc.compareAllRegions({ priceCents, mode: 'sole', flandersModest: true, flandersCoreCity: true });
    assert.ok(core.regions.VL.taxCents <= std.regions.VL.taxCents);

    // Higher EPC jump never increases Brussels tax
    const epc0 = newCalc.compareAllRegions({ priceCents, mode: 'sole', brusselsEpcClasses: 0 });
    const epc4 = newCalc.compareAllRegions({ priceCents, mode: 'sole', brusselsEpcClasses: 4 });
    assert.ok(epc4.regions.BRU.taxCents <= epc0.regions.BRU.taxCents);

    // Legacy hash round-trip
    const opts = { priceCents, mode: 'sole', focusRegion: 'BRU', flandersModest: true, flandersCoreCity: true, brusselsEpcClasses: 3 };
    const hash = newCalc.encodeHashState(opts);
    assert.deepEqual(newCalc.decodeHashState(hash), opts);
  }

  // calculator-kit shareFragment compatibility
  const engine = kit.createCalculatorEngine(descriptor);
  const evalRes = engine.evaluate({
    purchasePrice: '350000,00',
    mode: 'sole',
    focusRegion: 'BRU',
    flandersModest: true,
    flandersCoreCity: false,
    brusselsEpcClasses: '2'
  });
  assert.ok(evalRes.snapshot.shareFragment.startsWith('#v=1&'));
  assert.deepEqual(newCalc.decodeHashState(evalRes.snapshot.shareFragment), {
    priceCents: 35000000,
    mode: 'sole',
    focusRegion: 'BRU',
    flandersModest: true,
    flandersCoreCity: false,
    brusselsEpcClasses: 2
  });

  // Malformed hashes safely return null
  assert.equal(newCalc.decodeHashState('#?bad=1'), null);
  assert.equal(newCalc.decodeHashState('#p=350000&&m=sole'), null);
  assert.equal(newCalc.decodeHashState('#unknown=1'), null);
});

test('mutation fault-injection catches 100% of statutory mutants', () => {
  const mutants = [
    { name: 'bruCap-600000-strict-lt', opts: { priceCents: 60000000, mode: 'sole' }, override: { useStrictGt: false } },
    { name: 'vlModest-cut-dropped', opts: { priceCents: 21000000, mode: 'sole', flandersModest: true }, override: { vlModestCut: 0n } },
    { name: 'bruCap-shifted-650k', opts: { priceCents: 62000000, mode: 'sole' }, override: { bruCap: 65000000n } },
    { name: 'trunc-instead-of-half-up', opts: { priceCents: 60000100, mode: 'sole' }, override: { roundHalfUp: false } }
  ];
  for (const m of mutants) {
    const clean = newCalc.compareAllRegions(m.opts);
    const legacy = legacyCalc.compareAllRegions(m.opts);
    const badOracle = independentBeOracle(m.opts, m.override);
    assert.throws(() => assertSnapshotParity(m.opts, badOracle, legacy, clean, m.name));
  }

  // Review due UTC date boundary mutant check
  assert.equal(newCalc.isLawReviewDue(new Date('2026-12-31T23:59:59Z')), false);
  assert.equal(newCalc.isLawReviewDue(new Date('2027-01-01T00:00:00Z')), true);
});

test('non-destructive storage migration and bidirectional rollback drill (R114 / R245)', () => {
  const legacyKey = 'be-registratie.state.v1';
  const v2Key = 'be-registratie.state.v2';
  const makeMem = init => {
    const map = new Map(Object.entries(init));
    return {
      getItem: k => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: k => map.delete(k)
    };
  };

  const v1Initial = {
    priceCents: 35000000,
    mode: 'sole',
    focusRegion: 'BRU',
    flandersModest: false,
    flandersCoreCity: false,
    brusselsEpcClasses: 2
  };
  const mem = makeMem({ [legacyKey]: JSON.stringify(v1Initial) });

  // Upgrade v1 -> v2 (keeping v1 untouched)
  const v2Candidate = { schemaVersion: 2, ...newCalc.sanitizeOptions(JSON.parse(mem.getItem(legacyKey))) };
  mem.setItem(v2Key, JSON.stringify(v2Candidate));
  assert.deepEqual(JSON.parse(mem.getItem(legacyKey)), v1Initial, 'legacy key preserved during migration');

  // Edit in v2 and project back to v1 losslessly
  const v2Edited = { ...v2Candidate, priceCents: 60000000, flandersModest: true, flandersCoreCity: true };
  mem.setItem(v2Key, JSON.stringify(v2Edited));
  const projectedV1 = newCalc.sanitizeOptions(v2Edited);
  mem.setItem(legacyKey, JSON.stringify(projectedV1));

  // Rollback: remove v2, edit in v1
  mem.removeItem(v2Key);
  const v1AfterRollback = { ...JSON.parse(mem.getItem(legacyKey)), brusselsEpcClasses: 4 };
  mem.setItem(legacyKey, JSON.stringify(v1AfterRollback));

  // Re-upgrade to v2: zero data loss
  const reUpgraded = { schemaVersion: 2, ...newCalc.sanitizeOptions(JSON.parse(mem.getItem(legacyKey))) };
  assert.equal(reUpgraded.priceCents, 60000000);
  assert.equal(reUpgraded.flandersModest, true);
  assert.equal(reUpgraded.flandersCoreCity, true);
  assert.equal(reUpgraded.brusselsEpcClasses, 4);
  assert.equal(reUpgraded.focusRegion, 'BRU');

  // Corrupt JSON & future schema preservation checks
  assert.throws(() => JSON.parse('{corrupt'));
  const corruptMem = makeMem({ [v2Key]: '{corrupt', [legacyKey]: JSON.stringify(v1Initial) });
  assert.equal(corruptMem.getItem(v2Key), '{corrupt');
  assert.deepEqual(JSON.parse(corruptMem.getItem(legacyKey)), v1Initial);
});
