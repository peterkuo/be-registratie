'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "be-registratie",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "BE",
    "jurisdiction": "BE-Regional (Vlaanderen / Brussel / Wallonie)",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Vlaamse Belastingdienst (VLABEL) · Bruxelles Fiscalité · SPW Finances",
    "officialUrl": "https://www.vlaanderen.be/registratiebelasting",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Brussels",
    "sources": [
      "Vlaamse Overheid (Vlaanderen.be): Verkooprecht Vlaanderen — 2% enige eigen woning (vanaf 1 januari 2025), 12% standaardtarief, bescheiden woning €1.867 (€220.000 / €240.000 kernstad)",
      "Notaris.be & be.brussels: Wallonië 3% enige eigen woning / 12,5% standaard; Brussel 12,5% met €200.000 abattement (plafond €600.000) en +€25.000/EPB-klassesprong (min. 2)"
    ],
    "exclusions": [
      "Excludes notary fees, mortgage registration duties, and 21% VAT (BTW/TVA) on new-build properties"
    ],
    "assumptions": [
      "Existing residential property purchase in EUR; integer euro-cents with HALF_UP rounding"
    ]
  },
  "ruleSets": [
    {
      "id": "be-reg-2025-2026",
      "from": "2025-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "be2025_2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ",",
    "group": ".",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "purchasePrice",
      "type": "money",
      "min": "0",
      "max": "500000000",
      "default": "350000",
      "allowGrouping": true,
      "privacy": "public",
      "required": true
    },
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "sole",
        "other"
      ],
      "default": "sole",
      "privacy": "public",
      "required": true
    },
    {
      "id": "focusRegion",
      "type": "enum",
      "options": [
        "VL",
        "BRU",
        "WAL"
      ],
      "default": "VL",
      "privacy": "public",
      "required": true
    },
    {
      "id": "flandersModest",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "flandersCoreCity",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "brusselsEpcClasses",
      "type": "enum",
      "options": [
        "0",
        "2",
        "3",
        "4"
      ],
      "default": "0",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "be-benchmark-350k-sole",
      "kind": "synthetic",
      "values": {
        "purchasePrice": "350000",
        "mode": "sole",
        "focusRegion": "VL",
        "flandersModest": false,
        "flandersCoreCity": false,
        "brusselsEpcClasses": "0"
      }
    },
    {
      "id": "be-brussels-cliff-600k",
      "kind": "synthetic",
      "values": {
        "purchasePrice": "600000",
        "mode": "sole",
        "focusRegion": "BRU",
        "flandersModest": false,
        "flandersCoreCity": false,
        "brusselsEpcClasses": "0"
      }
    },
    {
      "id": "be-investment-400k",
      "kind": "synthetic",
      "values": {
        "purchasePrice": "400000",
        "mode": "other",
        "focusRegion": "VL",
        "flandersModest": false,
        "flandersCoreCity": false,
        "brusselsEpcClasses": "0"
      }
    }
  ],
  "params": {
    "be2025_2026": {
      "maxPriceCents": "500000000",
      "rateDenominator": "10000",
      "vlSoleRateBps": "200",
      "vlStandardRateBps": "1200",
      "vlModestReductionCents": "186700",
      "vlModestCapStandardCents": "22000000",
      "vlModestCapCoreCents": "24000000",
      "bruSoleRateBps": "1250",
      "bruStandardRateBps": "1250",
      "bruAbattementCents": "20000000",
      "bruAbattementCapCents": "60000000",
      "bruEpcStepCents": "2500000",
      "bruNearCliffMinCents": "55000000",
      "walSoleRateBps": "300",
      "walStandardRateBps": "1250",
      "epcClassMap": {
        "0": {
          "count": "0"
        },
        "2": {
          "count": "2"
        },
        "3": {
          "count": "3"
        },
        "4": {
          "count": "4"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "checkedPriceCents",
      "op": "round.clamp",
      "args": [
        "$in.purchasePrice"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxPriceCents"
    },
    {
      "id": "isPricePos",
      "op": "logic.gt",
      "args": [
        "$n.checkedPriceCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "safePriceDivisor",
      "op": "logic.if",
      "args": [
        "$n.isPricePos",
        "$n.checkedPriceCents",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "isSole",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        {
          "literal": "sole"
        }
      ]
    },
    {
      "id": "epcClassCount",
      "op": "lookup.exact",
      "args": [
        "$p.epcClassMap",
        "$in.brusselsEpcClasses"
      ],
      "field": "count"
    },
    {
      "id": "hasEpcJump",
      "op": "logic.gte",
      "args": [
        "$n.epcClassCount",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "vlNominalRateBps",
      "op": "logic.if",
      "args": [
        "$n.isSole",
        "$p.vlSoleRateBps",
        "$p.vlStandardRateBps"
      ]
    },
    {
      "id": "vlStandardTaxCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedPriceCents",
        "$p.vlStandardRateBps",
        "$p.rateDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vlGrossTaxCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedPriceCents",
        "$n.vlNominalRateBps",
        "$p.rateDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vlModestCapCents",
      "op": "logic.if",
      "args": [
        "$in.flandersCoreCity",
        "$p.vlModestCapCoreCents",
        "$p.vlModestCapStandardCents"
      ]
    },
    {
      "id": "vlModestActive",
      "op": "logic.and",
      "args": [
        "$n.isSole",
        "$in.flandersModest",
        "$n.isPricePos"
      ]
    },
    {
      "id": "vlModestEligible",
      "op": "logic.lte",
      "args": [
        "$n.checkedPriceCents",
        "$n.vlModestCapCents"
      ]
    },
    {
      "id": "vlModestApplied",
      "op": "logic.and",
      "args": [
        "$n.vlModestActive",
        "$n.vlModestEligible"
      ]
    },
    {
      "id": "vlCappedReduction",
      "op": "math.min",
      "args": [
        "$n.vlGrossTaxCents",
        "$p.vlModestReductionCents"
      ]
    },
    {
      "id": "vlReductionCents",
      "op": "logic.if",
      "args": [
        "$n.vlModestApplied",
        "$n.vlCappedReduction",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "vlModestNonAppliedStatus",
      "op": "logic.if",
      "args": [
        "$n.vlModestActive",
        {
          "literal": "overCap"
        },
        {
          "literal": "off"
        }
      ]
    },
    {
      "id": "vlAbattementStatus",
      "op": "logic.if",
      "args": [
        "$n.vlModestApplied",
        {
          "literal": "applied"
        },
        "$n.vlModestNonAppliedStatus"
      ]
    },
    {
      "id": "vlTaxCents",
      "op": "math.sub",
      "args": [
        "$n.vlGrossTaxCents",
        "$n.vlReductionCents"
      ]
    },
    {
      "id": "vlTotalAcquisitionCents",
      "op": "math.add",
      "args": [
        "$n.checkedPriceCents",
        "$n.vlTaxCents"
      ]
    },
    {
      "id": "vlEffRateRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.vlTaxCents",
        "$p.rateDenominator",
        "$n.safePriceDivisor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vlEffectiveRateBps",
      "op": "logic.if",
      "args": [
        "$n.isPricePos",
        "$n.vlEffRateRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "vlSavingsRaw",
      "op": "math.sub",
      "args": [
        "$n.vlStandardTaxCents",
        "$n.vlTaxCents"
      ]
    },
    {
      "id": "vlSavingsVsStandardCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.vlSavingsRaw"
      ]
    },
    {
      "id": "bruNominalRateBps",
      "op": "logic.if",
      "args": [
        "$n.isSole",
        "$p.bruSoleRateBps",
        "$p.bruStandardRateBps"
      ]
    },
    {
      "id": "bruStandardTaxCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedPriceCents",
        "$p.bruStandardRateBps",
        "$p.rateDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "bruSolePos",
      "op": "logic.and",
      "args": [
        "$n.isSole",
        "$n.isPricePos"
      ]
    },
    {
      "id": "bruUnderCap",
      "op": "logic.lte",
      "args": [
        "$n.checkedPriceCents",
        "$p.bruAbattementCapCents"
      ]
    },
    {
      "id": "bruAbattementApplied",
      "op": "logic.and",
      "args": [
        "$n.bruSolePos",
        "$n.bruUnderCap"
      ]
    },
    {
      "id": "bruEpcExtraRaw",
      "op": "math.mul",
      "args": [
        "$n.epcClassCount",
        "$p.bruEpcStepCents"
      ]
    },
    {
      "id": "bruEpcExtraCents",
      "op": "logic.if",
      "args": [
        "$n.hasEpcJump",
        "$n.bruEpcExtraRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "bruRawExemptSlice",
      "op": "math.add",
      "args": [
        "$p.bruAbattementCents",
        "$n.bruEpcExtraCents"
      ]
    },
    {
      "id": "bruClampedExemptSlice",
      "op": "math.min",
      "args": [
        "$n.checkedPriceCents",
        "$n.bruRawExemptSlice"
      ]
    },
    {
      "id": "bruExemptBaseCents",
      "op": "logic.if",
      "args": [
        "$n.bruAbattementApplied",
        "$n.bruClampedExemptSlice",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "bruAppliedStatus",
      "op": "logic.if",
      "args": [
        "$n.hasEpcJump",
        {
          "literal": "epc"
        },
        {
          "literal": "applied"
        }
      ]
    },
    {
      "id": "bruNonAppliedStatus",
      "op": "logic.if",
      "args": [
        "$n.bruSolePos",
        {
          "literal": "overCap"
        },
        {
          "literal": "off"
        }
      ]
    },
    {
      "id": "bruAbattementStatus",
      "op": "logic.if",
      "args": [
        "$n.bruAbattementApplied",
        "$n.bruAppliedStatus",
        "$n.bruNonAppliedStatus"
      ]
    },
    {
      "id": "bruTaxableBaseCents",
      "op": "math.sub",
      "args": [
        "$n.checkedPriceCents",
        "$n.bruExemptBaseCents"
      ]
    },
    {
      "id": "bruTaxCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.bruTaxableBaseCents",
        "$n.bruNominalRateBps",
        "$p.rateDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "bruTotalAcquisitionCents",
      "op": "math.add",
      "args": [
        "$n.checkedPriceCents",
        "$n.bruTaxCents"
      ]
    },
    {
      "id": "bruEffRateRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.bruTaxCents",
        "$p.rateDenominator",
        "$n.safePriceDivisor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "bruEffectiveRateBps",
      "op": "logic.if",
      "args": [
        "$n.isPricePos",
        "$n.bruEffRateRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "bruReductionRaw",
      "op": "math.sub",
      "args": [
        "$n.bruStandardTaxCents",
        "$n.bruTaxCents"
      ]
    },
    {
      "id": "bruReductionCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.bruReductionRaw"
      ]
    },
    {
      "id": "walNominalRateBps",
      "op": "logic.if",
      "args": [
        "$n.isSole",
        "$p.walSoleRateBps",
        "$p.walStandardRateBps"
      ]
    },
    {
      "id": "walStandardTaxCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedPriceCents",
        "$p.walStandardRateBps",
        "$p.rateDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "walTaxCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedPriceCents",
        "$n.walNominalRateBps",
        "$p.rateDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "walTotalAcquisitionCents",
      "op": "math.add",
      "args": [
        "$n.checkedPriceCents",
        "$n.walTaxCents"
      ]
    },
    {
      "id": "walEffRateRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.walTaxCents",
        "$p.rateDenominator",
        "$n.safePriceDivisor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "walEffectiveRateBps",
      "op": "logic.if",
      "args": [
        "$n.isPricePos",
        "$n.walEffRateRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "walSavingsRaw",
      "op": "math.sub",
      "args": [
        "$n.walStandardTaxCents",
        "$n.walTaxCents"
      ]
    },
    {
      "id": "walSavingsVsStandardCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.walSavingsRaw"
      ]
    },
    {
      "id": "walAbattementStatus",
      "op": "logic.if",
      "args": [
        "$n.isSole",
        {
          "literal": "uncapped"
        },
        {
          "literal": "off"
        }
      ]
    },
    {
      "id": "regionComparison",
      "op": "compare.cost",
      "args": [
        "$n.vlTaxCents",
        "$n.bruTaxCents",
        "$n.walTaxCents"
      ],
      "planIds": [
        "VL",
        "BRU",
        "WAL"
      ]
    },
    {
      "id": "maxTaxPair",
      "op": "math.max",
      "args": [
        "$n.vlTaxCents",
        "$n.bruTaxCents"
      ]
    },
    {
      "id": "maxTaxAll",
      "op": "math.max",
      "args": [
        "$n.maxTaxPair",
        "$n.walTaxCents"
      ]
    },
    {
      "id": "spreadRaw",
      "op": "math.sub",
      "args": [
        "$n.maxTaxAll",
        "$n.regionComparison.bestAmount"
      ]
    },
    {
      "id": "spreadCents",
      "op": "logic.if",
      "args": [
        "$n.isPricePos",
        "$n.spreadRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isOverBruCap",
      "op": "logic.gt",
      "args": [
        "$n.checkedPriceCents",
        "$p.bruAbattementCapCents"
      ]
    },
    {
      "id": "brusselsCliff",
      "op": "logic.and",
      "args": [
        "$n.isSole",
        "$n.isOverBruCap"
      ]
    },
    {
      "id": "isAboveNearCliff",
      "op": "logic.gte",
      "args": [
        "$n.checkedPriceCents",
        "$p.bruNearCliffMinCents"
      ]
    },
    {
      "id": "brusselsNearCliff",
      "op": "logic.and",
      "args": [
        "$n.isSole",
        "$n.isAboveNearCliff",
        "$n.bruUnderCap"
      ]
    },
    {
      "id": "isFocusBru",
      "op": "logic.eq",
      "args": [
        "$in.focusRegion",
        {
          "literal": "BRU"
        }
      ]
    },
    {
      "id": "isFocusWal",
      "op": "logic.eq",
      "args": [
        "$in.focusRegion",
        {
          "literal": "WAL"
        }
      ]
    },
    {
      "id": "focusedNonVlTaxCents",
      "op": "logic.if",
      "args": [
        "$n.isFocusBru",
        "$n.bruTaxCents",
        "$n.walTaxCents"
      ]
    },
    {
      "id": "focusedIsBruOrWal",
      "op": "logic.or",
      "args": [
        "$n.isFocusBru",
        "$n.isFocusWal"
      ]
    },
    {
      "id": "focusedTaxCents",
      "op": "logic.if",
      "args": [
        "$n.focusedIsBruOrWal",
        "$n.focusedNonVlTaxCents",
        "$n.vlTaxCents"
      ]
    }
  ],
  "outputs": [
    {
      "id": "priceCents",
      "ref": "$n.checkedPriceCents",
      "type": "money"
    },
    {
      "id": "vlNominalRateBps",
      "ref": "$n.vlNominalRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "vlEffectiveRateBps",
      "ref": "$n.vlEffectiveRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "vlStandardTaxCents",
      "ref": "$n.vlStandardTaxCents",
      "type": "money"
    },
    {
      "id": "vlGrossTaxCents",
      "ref": "$n.vlGrossTaxCents",
      "type": "money"
    },
    {
      "id": "vlReductionCents",
      "ref": "$n.vlReductionCents",
      "type": "money"
    },
    {
      "id": "vlTaxCents",
      "ref": "$n.vlTaxCents",
      "type": "money"
    },
    {
      "id": "vlTotalAcquisitionCents",
      "ref": "$n.vlTotalAcquisitionCents",
      "type": "money"
    },
    {
      "id": "vlSavingsVsStandardCents",
      "ref": "$n.vlSavingsVsStandardCents",
      "type": "money"
    },
    {
      "id": "vlAbattementStatus",
      "ref": "$n.vlAbattementStatus",
      "type": "text"
    },
    {
      "id": "vlModestCapCents",
      "ref": "$n.vlModestCapCents",
      "type": "money"
    },
    {
      "id": "bruNominalRateBps",
      "ref": "$n.bruNominalRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "bruEffectiveRateBps",
      "ref": "$n.bruEffectiveRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "bruStandardTaxCents",
      "ref": "$n.bruStandardTaxCents",
      "type": "money"
    },
    {
      "id": "bruExemptBaseCents",
      "ref": "$n.bruExemptBaseCents",
      "type": "money"
    },
    {
      "id": "bruTaxableBaseCents",
      "ref": "$n.bruTaxableBaseCents",
      "type": "money"
    },
    {
      "id": "bruReductionCents",
      "ref": "$n.bruReductionCents",
      "type": "money"
    },
    {
      "id": "bruTaxCents",
      "ref": "$n.bruTaxCents",
      "type": "money"
    },
    {
      "id": "bruTotalAcquisitionCents",
      "ref": "$n.bruTotalAcquisitionCents",
      "type": "money"
    },
    {
      "id": "bruAbattementStatus",
      "ref": "$n.bruAbattementStatus",
      "type": "text"
    },
    {
      "id": "walNominalRateBps",
      "ref": "$n.walNominalRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "walEffectiveRateBps",
      "ref": "$n.walEffectiveRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "walStandardTaxCents",
      "ref": "$n.walStandardTaxCents",
      "type": "money"
    },
    {
      "id": "walTaxCents",
      "ref": "$n.walTaxCents",
      "type": "money"
    },
    {
      "id": "walTotalAcquisitionCents",
      "ref": "$n.walTotalAcquisitionCents",
      "type": "money"
    },
    {
      "id": "walSavingsVsStandardCents",
      "ref": "$n.walSavingsVsStandardCents",
      "type": "money"
    },
    {
      "id": "walAbattementStatus",
      "ref": "$n.walAbattementStatus",
      "type": "text"
    },
    {
      "id": "regionComparison",
      "ref": "$n.regionComparison",
      "type": "breakdown"
    },
    {
      "id": "minTaxCents",
      "ref": "$n.regionComparison.bestAmount",
      "type": "money"
    },
    {
      "id": "maxTaxCents",
      "ref": "$n.maxTaxAll",
      "type": "money"
    },
    {
      "id": "spreadCents",
      "ref": "$n.spreadCents",
      "type": "money"
    },
    {
      "id": "brusselsCliff",
      "ref": "$n.brusselsCliff",
      "type": "boolean"
    },
    {
      "id": "brusselsNearCliff",
      "ref": "$n.brusselsNearCliff",
      "type": "boolean"
    },
    {
      "id": "focusedTaxCents",
      "ref": "$n.focusedTaxCents",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "compare",
        "refs": [
          "vlTaxCents",
          "bruTaxCents",
          "walTaxCents"
        ]
      },
      {
        "type": "chart"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "compare",
      "curve"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "allowlist",
    "shareFields": [
      "purchasePrice",
      "mode",
      "focusRegion",
      "flandersModest",
      "flandersCoreCity",
      "brusselsEpcClasses"
    ],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "BE-LAW-SPEC-01-VL-SOLE-350K",
      "BE-LAW-SPEC-02-VL-INVEST-350K",
      "BE-LAW-SPEC-03-WAL-SOLE-300K",
      "BE-LAW-SPEC-04-BRU-SOLE-400K",
      "BE-LAW-SPEC-05-BRU-INVEST-400K",
      "BE-BRU-SOLE-200K-FULL-EXEMPT",
      "BE-BRU-CLIFF-600K-AT-CAP",
      "BE-BRU-CLIFF-600001-OVER-CAP",
      "BE-BRU-EPC-2-JUMP-350K",
      "BE-BRU-EPC-3-CAP-250K",
      "BE-VL-MODEST-220K-AT-CAP",
      "BE-VL-MODEST-230K-STD-OVER",
      "BE-VL-MODEST-230K-CORE-APPLIED",
      "BE-VL-BRU-TIE-238095-20"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "comparison",
      "field"
    ],
    "print": true,
    "offline": true,
    "deferredUiCapabilities": {
      "slider": "Verified via DOM range input wiring & stability-smoke / headless browser tests",
      "storage": "Verified via tools/differential-and-migration.test.mjs non-destructive migration & rollback drill"
    }
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
