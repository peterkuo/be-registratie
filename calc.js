'use strict';

// Belgian regional property registration tax (2025-2026) — integer euro-cents math.
const LAW_META = Object.freeze({
  region: 'BE',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Vlaamse Belastingdienst (VLABEL) · Bruxelles Fiscalité · SPW Finances',
  officialUrl: 'https://www.vlaanderen.be/registratiebelasting'
});

const REGIONS = Object.freeze(['VL', 'BRU', 'WAL']);

const RULES = Object.freeze({
  VL: {
    code: 'VL',
    soleRateBps: 200,      // 2.00% from 2025-01-01
    standardRateBps: 1200, // 12.00%
    modestReductionCents: 186700, // €1,867 (from 2025-01-01)
    modestCapStandardCents: 22000000, // €220,000
    modestCapCoreCents: 24000000      // €240,000 (core cities & Vlaamse Rand)
  },
  BRU: {
    code: 'BRU',
    soleRateBps: 1250,     // 12.50%
    standardRateBps: 1250, // 12.50%
    abattementCents: 20000000, // €200,000 tax-free slice
    abattementCapCents: 60000000, // €600,000 hard price ceiling
    epcStepCents: 2500000  // €25,000 extra exempt base per EPC class jumped (min 2)
  },
  WAL: {
    code: 'WAL',
    soleRateBps: 300,      // 3.00% from 2025-01-01 (no price cap)
    standardRateBps: 1250  // 12.50%
  }
});

const DEFAULT_PRICE_CENTS = 35000000; // €350,000 realistic BE benchmark
const MAX_PRICE_CENTS = 500000000;    // €5,000,000

function parseIsoDateUtc(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return NaN;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const ms = Date.UTC(year, month - 1, day);
  const d = new Date(ms);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return NaN;
  }
  return ms;
}

function isLawReviewDue(now = new Date()) {
  const dueMs = parseIsoDateUtc(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtc >= dueMs;
}

function parseEuroInputToCents(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(MAX_PRICE_CENTS, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/[€\s]/g, '').trim();
  if (!cleaned) return 0;
  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');
  let normalized = cleaned;
  if (lastComma > lastDot) {
    if (lastDot === -1 && /^\d{1,3}(,\d{3})+$/.test(cleaned)) {
      normalized = cleaned.replaceAll(',', '');
    } else {
      normalized = cleaned.replaceAll('.', '').replace(',', '.');
    }
  } else if (lastDot > lastComma) {
    const afterDot = cleaned.slice(lastDot + 1);
    if (afterDot.length === 3 && /^\d+$/.test(afterDot) && cleaned.indexOf('.') !== -1) {
      normalized = cleaned.replaceAll('.', '');
    } else {
      normalized = cleaned.replaceAll(',', '');
    }
  } else {
    normalized = cleaned.replace(',', '.');
  }
  const val = Number.parseFloat(normalized);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(MAX_PRICE_CENTS, Math.round(val * 100));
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

function calcRegionTax(regionCode, opts) {
  const { priceCents, mode, flandersModest, flandersCoreCity, brusselsEpcClasses } = opts;
  const isSole = mode === 'sole';

  if (regionCode === 'VL') {
    const r = RULES.VL;
    const rateBps = isSole ? r.soleRateBps : r.standardRateBps;
    const standardTaxCents = Math.round((priceCents * r.standardRateBps) / 10000);
    const grossTaxCents = Math.round((priceCents * rateBps) / 10000);
    const modestCapCents = flandersCoreCity ? r.modestCapCoreCents : r.modestCapStandardCents;
    let reductionCents = 0;
    let modestStatus = 'off';
    if (isSole && flandersModest && priceCents > 0) {
      if (priceCents <= modestCapCents) {
        reductionCents = Math.min(grossTaxCents, r.modestReductionCents);
        modestStatus = 'applied';
      } else {
        modestStatus = 'overCap';
      }
    }
    const taxCents = grossTaxCents - reductionCents;
    const totalAcquisitionCents = priceCents + taxCents;
    const effectiveRateBps = priceCents > 0 ? Math.round((taxCents * 10000) / priceCents) : 0;
    return {
      code: 'VL',
      priceCents,
      nominalRateBps: rateBps,
      effectiveRateBps,
      taxableBaseCents: priceCents,
      exemptBaseCents: 0,
      grossTaxCents,
      reductionCents,
      taxCents,
      totalAcquisitionCents,
      standardTaxCents,
      savingsVsStandardCents: Math.max(0, standardTaxCents - taxCents),
      abattementStatus: modestStatus,
      modestCapCents
    };
  }

  if (regionCode === 'BRU') {
    const r = RULES.BRU;
    const rateBps = isSole ? r.soleRateBps : r.standardRateBps;
    const standardTaxCents = Math.round((priceCents * r.standardRateBps) / 10000);
    let exemptBaseCents = 0;
    let abattementStatus = 'off';
    if (isSole && priceCents > 0) {
      if (priceCents <= r.abattementCapCents) {
        const epcExtra = brusselsEpcClasses >= 2 ? brusselsEpcClasses * r.epcStepCents : 0;
        exemptBaseCents = Math.min(priceCents, r.abattementCents + epcExtra);
        abattementStatus = brusselsEpcClasses >= 2 ? 'epc' : 'applied';
      } else {
        abattementStatus = 'overCap';
      }
    }
    const taxableBaseCents = priceCents - exemptBaseCents;
    const taxCents = Math.round((taxableBaseCents * rateBps) / 10000);
    const totalAcquisitionCents = priceCents + taxCents;
    const effectiveRateBps = priceCents > 0 ? Math.round((taxCents * 10000) / priceCents) : 0;
    return {
      code: 'BRU',
      priceCents,
      nominalRateBps: rateBps,
      effectiveRateBps,
      taxableBaseCents,
      exemptBaseCents,
      grossTaxCents: standardTaxCents,
      reductionCents: Math.max(0, standardTaxCents - taxCents),
      taxCents,
      totalAcquisitionCents,
      standardTaxCents,
      savingsVsStandardCents: Math.max(0, standardTaxCents - taxCents),
      abattementStatus,
      capCents: r.abattementCapCents
    };
  }

  // Wallonia (WAL)
  const r = RULES.WAL;
  const rateBps = isSole ? r.soleRateBps : r.standardRateBps;
  const standardTaxCents = Math.round((priceCents * r.standardRateBps) / 10000);
  const taxCents = Math.round((priceCents * rateBps) / 10000);
  const totalAcquisitionCents = priceCents + taxCents;
  const effectiveRateBps = priceCents > 0 ? Math.round((taxCents * 10000) / priceCents) : 0;
  return {
    code: 'WAL',
    priceCents,
    nominalRateBps: rateBps,
    effectiveRateBps,
    taxableBaseCents: priceCents,
    exemptBaseCents: 0,
    grossTaxCents: taxCents,
    reductionCents: 0,
    taxCents,
    totalAcquisitionCents,
    standardTaxCents,
    savingsVsStandardCents: Math.max(0, standardTaxCents - taxCents),
    abattementStatus: isSole ? 'uncapped' : 'off'
  };
}

function compareAllRegions(rawInput = {}) {
  const opts = sanitizeOptions(rawInput);
  const regions = {
    VL: calcRegionTax('VL', opts),
    BRU: calcRegionTax('BRU', opts),
    WAL: calcRegionTax('WAL', opts)
  };
  const list = REGIONS.map(code => regions[code]);
  let minTax = Infinity;
  let maxTax = -Infinity;
  for (const item of list) {
    if (item.taxCents < minTax) minTax = item.taxCents;
    if (item.taxCents > maxTax) maxTax = item.taxCents;
  }
  const lowestCodes = opts.priceCents > 0
    ? list.filter(item => item.taxCents === minTax).map(item => item.code)
    : [];
  const spreadCents = opts.priceCents > 0 ? (maxTax - minTax) : 0;
  const brusselsCliff = opts.mode === 'sole' && opts.priceCents > RULES.BRU.abattementCapCents;
  const brusselsNearCliff = opts.mode === 'sole'
    && opts.priceCents >= 55000000
    && opts.priceCents <= RULES.BRU.abattementCapCents;

  return {
    options: opts,
    regions,
    lowestCodes,
    minTaxCents: opts.priceCents > 0 ? minTax : 0,
    maxTaxCents: opts.priceCents > 0 ? maxTax : 0,
    spreadCents,
    brusselsCliff,
    brusselsNearCliff
  };
}

function buildCurveSamples(opts) {
  const clean = sanitizeOptions(opts);
  // Sample €50k..€900k plus exact Brussels €600k/€600,001 cliff edges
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
  const raw = String(hashStr || '').replace(/^#/, '').trim();
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (!params.has('p') && !params.has('m')) return null;
  const priceEuros = Number(params.get('p'));
  const priceCents = Number.isFinite(priceEuros) && priceEuros >= 0
    ? Math.min(MAX_PRICE_CENTS, Math.round(priceEuros * 100))
    : DEFAULT_PRICE_CENTS;
  return sanitizeOptions({
    priceCents,
    mode: params.get('m') === 'other' ? 'other' : 'sole',
    focusRegion: params.get('f') || 'VL',
    flandersModest: params.get('vm') === '1',
    flandersCoreCity: params.get('vc') === '1',
    brusselsEpcClasses: Number(params.get('epc')) || 0
  });
}

const calcApi = {
  LAW_META,
  REGIONS,
  RULES,
  DEFAULT_PRICE_CENTS,
  MAX_PRICE_CENTS,
  parseIsoDateUtc,
  isLawReviewDue,
  parseEuroInputToCents,
  sanitizeOptions,
  calcRegionTax,
  compareAllRegions,
  buildCurveSamples,
  encodeHashState,
  decodeHashState
};

if (typeof module !== 'undefined' && typeof document === 'undefined') {
  module.exports = calcApi;
} else if (typeof window !== 'undefined') {
  window.beCalc = calcApi;
}
