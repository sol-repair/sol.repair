/**
 * Tests for the rent era table (src/lib/rent.ts).
 *
 * The table is the single source for every rent figure the site shows.
 * These tests pin three things: the table itself (six eras, the per-byte
 * figures, every deposit as the chain returned it), the legacy export
 * surface (the four names the site has always imported keep their values
 * and their behavior), and the strings the pages render today, so that
 * the table provably reproduces the copy the site has always shown.
 *
 * What the site would show the day a further step activates is rehearsed
 * here at the module level and at the page level in
 * tests/rentActivation.test.tsx.
 */

import { describe, expect, it } from "vitest";

import {
  EXAMPLE_SCAN,
  MAINNET_RENT_STEP,
  RENT_ERAS,
  RENT_RANGE_HIGH_TEXT,
  RENT_RANGE_LOW_TEXT,
  TOKEN_2022_ACCOUNT_DATA_LENGTH,
  TOKEN_ACCOUNT_DATA_LENGTH,
  TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT,
  TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY,
  estimateRentRange,
  formatAboutSol,
  formatExampleSol,
  formatRentSol,
  rentAtStep,
  rentEraDeposit,
  withThousandsSeparators,
} from "../src/lib/rent";

describe("the era table", () => {
  it("carries the six SIMD-0437 eras, oldest first", () => {
    expect(RENT_ERAS.map((era) => era.step)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(RENT_ERAS.map((era) => era.lamportsPerByte)).toEqual([
      6_960, 6_333, 5_080, 2_575, 1_322, 696,
    ]);
    expect(TOKEN_ACCOUNT_DATA_LENGTH).toBe(165);
    expect(TOKEN_2022_ACCOUNT_DATA_LENGTH).toBe(170);
  });

  it("derives every deposit as (128 + data length) x the rate", () => {
    // The figures the chain has returned, by cluster and date:
    //   mainnet, 2026-12-07: step 2 (1,488,440 and 1,513,840)
    //   devnet and testnet, 2026-12-07: step 3 (754,475 and 767,350)
    //   mainnet, 2026-09-03 and 2026-09-04: steps 0 and 1 (the dates
    //   tests/rent.test.ts records)
    // Steps 4 and 5: no cluster has returned these; they are arithmetic.
    expect(RENT_ERAS.map((era) => rentEraDeposit(era.step, 165))).toEqual([
      2_039_280, 1_855_569, 1_488_440, 754_475, 387_346, 203_928,
    ]);
    expect(RENT_ERAS.map((era) => rentEraDeposit(era.step, 170))).toEqual([
      2_074_080, 1_887_234, 1_513_840, 767_350, 393_956, 207_408,
    ]);
  });

  it("notes which cluster last returned each era, and which eras no cluster has returned", () => {
    expect(
      RENT_ERAS.map((era) => era.chainVerified?.cluster ?? null)
    ).toEqual(["mainnet-beta", "mainnet-beta", "mainnet-beta", "devnet", null, null]);
    expect(
      RENT_ERAS.map((era) => era.chainVerified?.date ?? null)
    ).toEqual(["2026-09-03", "2026-09-04", "2026-12-07", "2026-12-07", null, null]);
  });

  it("has mainnet on step 2, the step whose standard deposit is 1,488,440", () => {
    expect(MAINNET_RENT_STEP).toBe(2);
    expect(rentEraDeposit(MAINNET_RENT_STEP, 165)).toBe(1_488_440);
    expect(RENT_ERAS[MAINNET_RENT_STEP].chainVerified).toEqual({
      cluster: "mainnet-beta",
      date: "2026-12-07",
    });
  });
});

describe("the legacy export surface is unchanged", () => {
  // Owner word, 2026-12-07: nothing that already uses the site or the
  // code may be impacted, and legacy support stays. The four names below
  // are the module's original exports. This pins the surface itself:
  // the names, the signature and the behavior. The VALUES move with
  // MAINNET_RENT_STEP and are pinned by tests/rent.test.ts and by the
  // "has mainnet on step 2" test above.
  it("keeps the four original names, their signature and their behavior", () => {
    expect(TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY).toBe(2_039_280);
    expect(TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT).toBe(
      rentEraDeposit(MAINNET_RENT_STEP, TOKEN_ACCOUNT_DATA_LENGTH)
    );
    expect(estimateRentRange.length).toBe(1);
    // [newer, older], each the count times that era's deposit.
    expect(estimateRentRange(10)).toEqual([
      10n * BigInt(TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT),
      10n * BigInt(TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY),
    ]);
    // Out-of-range and non-integer counts are noise, not estimates.
    expect(estimateRentRange(0)).toBeNull();
    expect(estimateRentRange(-5)).toBeNull();
    expect(estimateRentRange(10.5)).toBeNull();
    expect(estimateRentRange(1_000_000)).toBeNull();
    // Eight decimals, trailing zeros dropped, nothing hidden.
    expect(formatRentSol(2_039_280n)).toBe("0.00203928");
    expect(formatRentSol(61_178_400n)).toBe("0.0611784");
  });
});

describe("the strings the pages render today", () => {
  it("rounds up to five decimals, the rule behind every about figure the site has shipped", () => {
    // One rule reproduces all five. Nearest rounding reads the range's
    // high end as 0.00207, which is not the string the pages show.
    expect(formatAboutSol(1_488_440)).toBe("0.00149");
    expect(formatAboutSol(2_074_080)).toBe("0.00208");
    expect(formatAboutSol(2_039_280)).toBe("0.00204");
    expect(formatAboutSol(1_855_569)).toBe("0.00186");
    expect((2_074_080 / 1_000_000_000).toFixed(5)).toBe("0.00207");
  });

  it("reads the per-account rent range as 0.00149 to 0.00208", () => {
    expect(RENT_RANGE_LOW_TEXT).toBe("0.00149");
    expect(RENT_RANGE_HIGH_TEXT).toBe("0.00208");
  });

  it("reads the homepage example scan as it has always rendered", () => {
    expect(EXAMPLE_SCAN.solTexts).toEqual(["0.002039", "0.002074", "0.001488"]);
    expect(EXAMPLE_SCAN.totalText).toBe("0.005601");
    expect(formatExampleSol(1_488_440)).toBe("0.001488");
  });

  it("groups thousands by plain string math, with no locale API", () => {
    expect(withThousandsSeparators(2_039_280)).toBe("2,039,280");
    expect(withThousandsSeparators(754_475)).toBe("754,475");
    expect(withThousandsSeparators(696)).toBe("696");
  });
});

describe("the activation-day switch", () => {
  it("equals the module's own exports at the current step", () => {
    // tests/rentActivation.test.tsx serves rentAtStep(3) in place of the
    // module's exports. That is a faithful flip only if this holds.
    const atCurrent = rentAtStep(MAINNET_RENT_STEP);
    expect(atCurrent.TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT).toBe(
      TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT
    );
    expect(atCurrent.RENT_RANGE_LOW_TEXT).toBe(RENT_RANGE_LOW_TEXT);
    expect(atCurrent.EXAMPLE_SCAN).toEqual(EXAMPLE_SCAN);
    for (const count of [1, 10, 30, 0, -5, 10.5, 100_000]) {
      expect(atCurrent.estimateRentRange(count)).toEqual(estimateRentRange(count));
    }
  });

  it("reads what the site shows the day step 3 activates", () => {
    const step3 = rentAtStep(3);
    expect(step3.TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT).toBe(754_475);
    // Round up gives 0.00076. Nearest rounding would give 0.00075, and
    // nearest is not the rule (see the rounding test above).
    expect(step3.RENT_RANGE_LOW_TEXT).toBe("0.00076");
    // The high end is the oldest era's deposit and never moves.
    expect(RENT_RANGE_HIGH_TEXT).toBe("0.00208");
    expect("RENT_RANGE_HIGH_TEXT" in step3).toBe(false);
    expect(step3.EXAMPLE_SCAN.solTexts).toEqual([
      "0.002039",
      "0.002074",
      "0.000754",
    ]);
    expect(step3.EXAMPLE_SCAN.totalText).toBe("0.004867");
    expect(step3.estimateRentRange(10)).toEqual([7_544_750n, 20_392_800n]);
  });
});
