'use strict';

// Adapter over calculator-kit deterministic BigInt engine (calc-kit.js + calc-descriptor.js).
// Preserves the public beCalc / CommonJS contract with zero duplicated statutory math.
(() => {
  const isNodeCjs = typeof module !== 'undefined' && typeof document === 'undefined';
  const kit = isNodeCjs ? require('./calc-kit.js') : window.CalculatorKit;
  const descriptor = isNodeCjs ? require('./calc-descriptor.js') : window.CalculatorDescriptor;

  if (!kit || !descriptor) {
    throw new Error('Missing calculator-kit runtime or descriptor');
  }

  const engine = kit.createCalculatorEngine(descriptor);
  const p = descriptor.params.be2025_2026;

  const LAW_META = Object.freeze({
    region: descriptor.LAW_META.region,
    taxYear: descriptor.LAW_META.taxYear,
    effectiveFrom: descriptor.LAW_META.effectiveFrom,
    reviewDue: descriptor.LAW_META.reviewDue,
    authority: descriptor.LAW_META.authority,
    officialUrl: descriptor.LAW_META.officialUrl
  });

  const REGIONS = Object.freeze(['VL', 'BRU', 'WAL']);

  const RULES = Object.freeze({
    VL: Object.freeze({
      code: 'VL',
      soleRateBps: Number(p.vlSoleRateBps),
      standardRateBps: Number(p.vlStandardRateBps),
      modestReductionCents: Number(p.vlModestReductionCents),
      modestCapStandardCents: Number(p.vlModestCapStandardCents),
      modestCapCoreCents: Number(p.vlModestCapCoreCents)
    }),
    BRU: Object.freeze({
      code: 'BRU',
      soleRateBps: Number(p.bruSoleRateBps),
      standardRateBps: Number(p.bruStandardRateBps),
      abattementCents: Number(p.bruAbattementCents),
      abattementCapCents: Number(p.bruAbattementCapCents),
      epcStepCents: Number(p.bruEpcStepCents)
    }),
    WAL: Object.freeze({
      code: 'WAL',
      soleRateBps: Number(p.walSoleRateBps),
      standardRateBps: Number(p.walStandardRateBps)
    })
  });

  const DEFAULT_PRICE_CENTS = 35000000;
  const MAX_PRICE_CENTS = Number(p.maxPriceCents);
  const MAX_PRICE_BIGINT = BigInt(p.maxPriceCents);
  const ALLOWED_HASH_KEYS = new Set([
    'p', 'm', 'f', 'vm', 'vc', 'epc',
    'v', 'purchasePrice', 'mode', 'focusRegion', 'flandersModest', 'flandersCoreCity', 'brusselsEpcClasses'
  ]);

  function parseIsoDateUtc(iso) {
    const parsed = kit.parseStrictIsoDate(String(iso || '').trim());
    if (parsed.status !== 'ok') return NaN;
    const { year, month, day } = parsed.value;
    return Date.UTC(year, month - 1, day);
  }

  // R130: UTC date >= LAW_META.reviewDue triggers warning banner while keeping calculations open.
  function isLawReviewDue(now = new Date()) {
    const dueMs = parseIsoDateUtc(LAW_META.reviewDue);
    if (!Number.isFinite(dueMs)) return false;
    const d = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(d.getTime())) return false;
    const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return todayUtc >= dueMs;
  }

  function parseEuroInputStrict(raw) {
    if (typeof raw === 'number') {
      if (!Number.isFinite(raw) || raw < 0) {
        return { ok: false, status: 'invalid', cents: null, reason: 'negative-or-nonfinite' };
      }
      try {
        const centsBig = kit.roundMajorNumberToMinorBigInt(raw, 2, 'HALF_UP');
        if (centsBig > MAX_PRICE_BIGINT) {
          return { ok: false, status: 'outOfRange', cents: null, reason: 'above-max' };
        }
        return { ok: true, status: 'ok', cents: kit.toSafeIntegerOrThrow(centsBig), reason: null };
      } catch {
        return { ok: false, status: 'outOfRange', cents: null, reason: 'above-max' };
      }
    }

    const stripped = String(raw ?? '').replace(/[€\u0020\u00A0\u202F]/g, '').trim();
    if (!stripped) {
      return { ok: false, status: 'missing', cents: null, reason: 'empty' };
    }

    const lastDot = stripped.lastIndexOf('.');
    const lastComma = stripped.lastIndexOf(',');
    let decimal = ',';
    let group = '.';

    if (lastComma > lastDot) {
      if (lastDot === -1 && /^\d{1,3}(,\d{3})+$/.test(stripped)) {
        decimal = '.';
        group = ',';
      } else {
        decimal = ',';
        group = '.';
      }
    } else if (lastDot > lastComma) {
      if (lastComma !== -1 || /^\d+\.\d{1,2}$/.test(stripped)) {
        decimal = '.';
        group = ',';
      } else {
        decimal = ',';
        group = '.';
      }
    }

    const parsed = kit.parseStrictInputNumber(stripped, {
      digits: 2,
      decimal,
      group,
      allowGrouping: true,
      allowSpaceGrouping: false,
      signed: false,
      min: 0n,
      max: MAX_PRICE_BIGINT
    });

    if (parsed.status !== 'ok') {
      return { ok: false, status: parsed.status, cents: null, reason: parsed.reason };
    }
    try {
      return { ok: true, status: 'ok', cents: kit.toSafeIntegerOrThrow(parsed.value), reason: null };
    } catch {
      return { ok: false, status: 'outOfRange', cents: null, reason: 'above-max' };
    }
  }

  function parseEuroInputToCents(raw) {
    const res = parseEuroInputStrict(raw);
    if (!res.ok) return 0;
    return res.cents;
  }

  function sanitizeOptions(input = {}) {
    const priceCents = Math.max(0, Math.min(MAX_PRICE_CENTS, Math.round(Number(input.priceCents) || 0)));
    const mode = input.mode === 'other' ? 'other' : 'sole';
    const focusRegion = REGIONS.includes(input.focusRegion) ? input.focusRegion : 'VL';
    const flandersModest = Boolean(input.flandersModest);
    const flandersCoreCity = Boolean(input.flandersCoreCity);
    const rawEpc = Number(input.brusselsEpcClasses) || 0;
    const brusselsEpcClasses = [0, 2, 3, 4].includes(rawEpc) ? rawEpc : 0;
    return {
      priceCents,
      mode,
      focusRegion,
      flandersModest,
      flandersCoreCity,
      brusselsEpcClasses
    };
  }

  function evaluateKit(opts) {
    const clean = sanitizeOptions(opts);
    const priceStr = kit.formatMinorToDecimalString(BigInt(clean.priceCents), 2, ',');
    const res = engine.evaluate({
      purchasePrice: priceStr,
      mode: clean.mode,
      focusRegion: clean.focusRegion,
      flandersModest: clean.flandersModest,
      flandersCoreCity: clean.flandersCoreCity,
      brusselsEpcClasses: String(clean.brusselsEpcClasses)
    });
    if (!res.actionsAllowed || !res.snapshot) {
      throw new Error(`calculator-kit evaluation failed: ${res.reason || res.status}`);
    }
    return { clean, out: res.snapshot.outputs };
  }

  function toNum(v) {
    return typeof v === 'bigint' ? kit.toSafeIntegerOrThrow(v) : Number(v);
  }

  function mapRegions(clean, out) {
    const priceCents = toNum(out.priceCents);
    return {
      VL: {
        code: 'VL',
        priceCents,
        nominalRateBps: toNum(out.vlNominalRateBps),
        effectiveRateBps: toNum(out.vlEffectiveRateBps),
        taxableBaseCents: priceCents,
        exemptBaseCents: 0,
        grossTaxCents: toNum(out.vlGrossTaxCents),
        reductionCents: toNum(out.vlReductionCents),
        taxCents: toNum(out.vlTaxCents),
        totalAcquisitionCents: toNum(out.vlTotalAcquisitionCents),
        standardTaxCents: toNum(out.vlStandardTaxCents),
        savingsVsStandardCents: toNum(out.vlSavingsVsStandardCents),
        abattementStatus: out.vlAbattementStatus,
        modestCapCents: toNum(out.vlModestCapCents)
      },
      BRU: {
        code: 'BRU',
        priceCents,
        nominalRateBps: toNum(out.bruNominalRateBps),
        effectiveRateBps: toNum(out.bruEffectiveRateBps),
        taxableBaseCents: toNum(out.bruTaxableBaseCents),
        exemptBaseCents: toNum(out.bruExemptBaseCents),
        grossTaxCents: toNum(out.bruStandardTaxCents),
        reductionCents: toNum(out.bruReductionCents),
        taxCents: toNum(out.bruTaxCents),
        totalAcquisitionCents: toNum(out.bruTotalAcquisitionCents),
        standardTaxCents: toNum(out.bruStandardTaxCents),
        savingsVsStandardCents: toNum(out.bruReductionCents),
        abattementStatus: out.bruAbattementStatus,
        capCents: RULES.BRU.abattementCapCents
      },
      WAL: {
        code: 'WAL',
        priceCents,
        nominalRateBps: toNum(out.walNominalRateBps),
        effectiveRateBps: toNum(out.walEffectiveRateBps),
        taxableBaseCents: priceCents,
        exemptBaseCents: 0,
        grossTaxCents: toNum(out.walTaxCents),
        reductionCents: 0,
        taxCents: toNum(out.walTaxCents),
        totalAcquisitionCents: toNum(out.walTotalAcquisitionCents),
        standardTaxCents: toNum(out.walStandardTaxCents),
        savingsVsStandardCents: toNum(out.walSavingsVsStandardCents),
        abattementStatus: out.walAbattementStatus
      }
    };
  }

  function calcRegionTax(regionCode, opts) {
    const { clean, out } = evaluateKit(opts);
    const regions = mapRegions(clean, out);
    return regions[regionCode] || regions.WAL;
  }

  function compareAllRegions(rawInput = {}) {
    const { clean, out } = evaluateKit(rawInput);
    const regions = mapRegions(clean, out);
    const hasPrice = clean.priceCents > 0;
    const lowestCodes = hasPrice ? [...out.regionComparison.winnerIds] : [];

    return {
      options: clean,
      regions,
      lowestCodes,
      minTaxCents: hasPrice ? toNum(out.minTaxCents) : 0,
      maxTaxCents: hasPrice ? toNum(out.maxTaxCents) : 0,
      spreadCents: hasPrice ? toNum(out.spreadCents) : 0,
      brusselsCliff: Boolean(out.brusselsCliff),
      brusselsNearCliff: Boolean(out.brusselsNearCliff)
    };
  }

  function buildCurveSamples(opts) {
    const clean = sanitizeOptions(opts);
    const points = [
      5000000, 10000000, 15000000, 20000000, 25000000, 30000000,
      35000000, 40000000, 45000000, 50000000, 55000000, 60000000,
      60000100, 65000000, 70000000, 75000000, 80000000, 85000000, 90000000
    ];
    return points.map(priceCents => {
      const cmp = compareAllRegions({ ...clean, priceCents });
      return {
        priceCents,
        VL: cmp.regions.VL.taxCents,
        BRU: cmp.regions.BRU.taxCents,
        WAL: cmp.regions.WAL.taxCents
      };
    });
  }

  function encodeHashState(opts) {
    const clean = sanitizeOptions(opts);
    const params = new URLSearchParams();
    params.set('p', String(Math.round(clean.priceCents / 100)));
    params.set('m', clean.mode);
    params.set('f', clean.focusRegion);
    if (clean.flandersModest) params.set('vm', '1');
    if (clean.flandersCoreCity) params.set('vc', '1');
    if (clean.brusselsEpcClasses >= 2) params.set('epc', String(clean.brusselsEpcClasses));
    return '#' + params.toString();
  }

  function decodeHashState(hashStr) {
    const parsed = kit.parseStrictScenarioHash(hashStr, ALLOWED_HASH_KEYS);
    if (parsed.status !== 'valid') return null;
    const kv = parsed.params;
    const hasLegacy = Object.hasOwn(kv, 'p') || Object.hasOwn(kv, 'm');
    const hasKit = Object.hasOwn(kv, 'purchasePrice') || Object.hasOwn(kv, 'mode');
    if (!hasLegacy && !hasKit) return null;

    let priceCents = DEFAULT_PRICE_CENTS;
    const rawPrice = Object.hasOwn(kv, 'p') ? kv.p : kv.purchasePrice;
    if (rawPrice !== undefined) {
      const strict = parseEuroInputStrict(rawPrice);
      priceCents = strict.ok ? strict.cents : DEFAULT_PRICE_CENTS;
    }

    const modeVal = Object.hasOwn(kv, 'm') ? kv.m : kv.mode;
    const focusVal = Object.hasOwn(kv, 'f') ? kv.f : kv.focusRegion;
    const modestVal = Object.hasOwn(kv, 'vm') ? kv.vm === '1' : kv.flandersModest === 'true';
    const coreVal = Object.hasOwn(kv, 'vc') ? kv.vc === '1' : kv.flandersCoreCity === 'true';
    const epcRaw = Object.hasOwn(kv, 'epc') ? kv.epc : kv.brusselsEpcClasses;

    return sanitizeOptions({
      priceCents,
      mode: modeVal === 'other' ? 'other' : 'sole',
      focusRegion: focusVal || 'VL',
      flandersModest: modestVal,
      flandersCoreCity: coreVal,
      brusselsEpcClasses: Number(epcRaw) || 0
    });
  }

  const calcApi = {
    LAW_META,
    REGIONS,
    RULES,
    DEFAULT_PRICE_CENTS,
    MAX_PRICE_CENTS,
    ENGINE_VERSION: kit.ENGINE_VERSION,
    parseIsoDateUtc,
    isLawReviewDue,
    parseEuroInputStrict,
    parseEuroInputToCents,
    sanitizeOptions,
    calcRegionTax,
    compareAllRegions,
    buildCurveSamples,
    encodeHashState,
    decodeHashState
  };

  if (isNodeCjs) {
    module.exports = calcApi;
  } else if (typeof window !== 'undefined') {
    window.beCalc = calcApi;
  }
})();
