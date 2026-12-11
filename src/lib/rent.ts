/**
 * Rent figures for the guide pages.
 *
 * These numbers are not marketing copy. They are the rent-exempt
 * minimums for token accounts, read straight from the chain
 * (getMinimumBalanceForRentExemption) and kept in ONE table, RENT_ERAS.
 * Every rent figure and every rent string the site shows derives from
 * that table; none of it is typed into a page by hand.
 *
 * The network is lowering the rent rate in steps (SIMD-0437). An account
 * keeps the deposit it was funded with, so the site speaks in ranges: the
 * current step's deposit at the low end, the oldest era's at the high
 * end. MAINNET_RENT_STEP is the one constant that changes on the day a
 * further step activates, and tests/rentActivation.test.tsx rehearses
 * that flip.
 *
 * The four original exports keep their names, values and signatures:
 * TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY, TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT,
 * estimateRentRange and formatRentSol. Everything else here is additive.
 *
 * No React in this file. Pure math, importable from tests. Every string
 * is built by plain arithmetic, with no locale API, so the server and the
 * browser produce the same bytes.
 */

/** Data length of a standard token account, in bytes. */
export const TOKEN_ACCOUNT_DATA_LENGTH = 165;

/** Data length of the Token-2022 account behind the site's larger
 *  figures: the 165-byte base plus one five-byte extension. */
export const TOKEN_2022_ACCOUNT_DATA_LENGTH = 170;

/** The fixed overhead the network adds to an account's data length
 *  before multiplying by the per-byte rate. */
const ACCOUNT_OVERHEAD_BYTES = 128;

/** A cluster a chain read can come from. */
export type RentCluster = "mainnet-beta" | "devnet" | "testnet";

/** One rent era of the SIMD-0437 schedule. */
export interface RentEra {
  /** 0 is the original rate; 1 to 5 are the proposal's steps. */
  readonly step: number;
  /** The era's rate, in lamports per byte. */
  readonly lamportsPerByte: number;
  /** The newest read that returned this era's deposits, and the cluster
   *  that returned it. Null when no cluster has returned one yet: that
   *  era is arithmetic from the proposal, not an observation. */
  readonly chainVerified: {
    readonly cluster: RentCluster;
    /** ISO date of the read. */
    readonly date: string;
  } | null;
}

/** The six rent eras, oldest first. The single source for every rent
 *  figure on the site. The per-byte figures are the proposal's own; each
 *  deposit below is (128 + data length) x the rate. */
export const RENT_ERAS: readonly RentEra[] = [
  // 2,039,280 lamports for 165 bytes on mainnet on 2026-09-02 and
  // 2026-09-03, the dates tests/rent.test.ts records.
  {
    step: 0,
    lamportsPerByte: 6_960,
    chainVerified: { cluster: "mainnet-beta", date: "2026-09-03" },
  },
  // 1,855,569 lamports for 165 bytes on mainnet on 2026-09-04, epoch
  // 1028, the date tests/rent.test.ts records.
  {
    step: 1,
    lamportsPerByte: 6_333,
    chainVerified: { cluster: "mainnet-beta", date: "2026-09-04" },
  },
  // 1,488,440 and 1,513,840 lamports on mainnet: first read 2026-09-14
  // at slot 447,121,307, re-read 2026-12-07.
  {
    step: 2,
    lamportsPerByte: 5_080,
    chainVerified: { cluster: "mainnet-beta", date: "2026-12-07" },
  },
  // 754,475 and 767,350 lamports on devnet and on testnet, 2026-12-07.
  // Mainnet has not returned these.
  {
    step: 3,
    lamportsPerByte: 2_575,
    chainVerified: { cluster: "devnet", date: "2026-12-07" },
  },
  // No cluster has returned a deposit at either of the last two rates.
  { step: 4, lamportsPerByte: 1_322, chainVerified: null },
  { step: 5, lamportsPerByte: 696, chainVerified: null },
];

/** The rent-exempt deposit, in lamports, for an account of `dataLength`
 *  bytes funded in era `step`. */
export function rentEraDeposit(step: number, dataLength: number): number {
  return (ACCOUNT_OVERHEAD_BYTES + dataLength) * RENT_ERAS[step].lamportsPerByte;
}

/** The SIMD-0437 step mainnet is on today. THE ONE CONSTANT that changes
 *  on the day a further step activates: every current-step figure in this
 *  module and on the site derives from it. Chain-verified 2026-12-07:
 *  1,488,440 lamports for 165 bytes on mainnet. The trigger for the next
 *  flip is a mainnet read that no longer returns 1,488,440. */
export const MAINNET_RENT_STEP = 2;

/** Rent-exempt minimum for a 165-byte token account created before
 *  mainnet epoch 1028 (2026-09-04). Re-verified 2026-09-03. */
export const TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY = rentEraDeposit(
  0,
  TOKEN_ACCOUNT_DATA_LENGTH
);

/** Rent-exempt minimum after the second SIMD-0437 step-down. Read
 *  directly from the chain on 2026-09-14 at slot 447,121,307, and
 *  re-read 2026-12-07. Moves with MAINNET_RENT_STEP. */
export const TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT = rentEraDeposit(
  MAINNET_RENT_STEP,
  TOKEN_ACCOUNT_DATA_LENGTH
);

/** A count the calculator will actually stand behind. Fewer than one
 *  account is not a wallet, and six figures of empty accounts has
 *  never been observed; anything outside this range is treated as
 *  input noise, not an estimate. */
const MIN_ACCOUNTS = 1;
const MAX_ACCOUNTS = 99_999;

/** The estimate for one pair of per-account deposits: [newer, older]. */
function rentRangeFor(
  accountCount: number,
  current: number,
  legacy: number
): [bigint, bigint] | null {
  if (!Number.isInteger(accountCount)) return null;
  if (accountCount < MIN_ACCOUNTS || accountCount > MAX_ACCOUNTS) return null;
  const count = BigInt(accountCount);
  return [count * BigInt(current), count * BigInt(legacy)];
}

/** Estimated rent locked in a number of empty token accounts as a
 *  [newer, older] lamports range, or null when the count is not a real
 *  account count. Accounts created before 2026-09-04 hold the legacy
 *  amount, so a range, not one number, is the honest estimate. */
export function estimateRentRange(
  accountCount: number
): [bigint, bigint] | null {
  return rentRangeFor(
    accountCount,
    TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT,
    TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY
  );
}

/** Lamports to a SOL string with no trailing-zero decoration. This
 *  matches how the fee ledger formats amounts: plain digits, nothing
 *  hidden by rounding. */
export function formatRentSol(lamports: bigint): string {
  const sol = Number(lamports) / 1_000_000_000;
  return sol.toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
}

/** SOL text rounded UP to five decimals. This is the rule behind every
 *  "about" figure the site ships: 1,488,440 lamports reads 0.00149 and
 *  2,074,080 reads 0.00208, the strings the pages have always shown. Five
 *  decimals of SOL is 10,000 lamports, so the rounding is done in whole
 *  lamports first and the result is the same in every runtime. */
export function formatAboutSol(lamports: number): string {
  const roundedUp = Math.ceil(lamports / 10_000) * 10_000;
  return (roundedUp / 1_000_000_000).toFixed(5);
}

/** Lamports cut, not rounded, at six decimals of SOL (1,000 lamports). */
function cutAtSixDecimals(lamports: number): number {
  return Math.floor(lamports / 1_000) * 1_000;
}

/** SOL text cut at six decimals: the figures of the homepage's example
 *  scan. */
export function formatExampleSol(lamports: number): string {
  return (cutAtSixDecimals(lamports) / 1_000_000_000).toFixed(6);
}

/** A whole number with thousands separators, by plain string math. No
 *  locale API: the homepage must format identically on server and
 *  browser. */
export function withThousandsSeparators(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** The low end of the per-account rent range, as "about" SOL text: the
 *  current step's standard-account deposit. Moves with MAINNET_RENT_STEP. */
export const RENT_RANGE_LOW_TEXT = formatAboutSol(
  TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT
);

/** The high end of the per-account rent range, as "about" SOL text: the
 *  oldest era's Token-2022 deposit. The oldest accounts keep what they
 *  were funded with, so this end never moves. */
export const RENT_RANGE_HIGH_TEXT = formatAboutSol(
  rentEraDeposit(0, TOKEN_2022_ACCOUNT_DATA_LENGTH)
);

/** The figures of the homepage's example scan (PreConnectInfo): the
 *  "recovers X SOL" text of each of its three rows, and the line under
 *  them. The rows span the whole range: the oldest era's standard
 *  deposit, the oldest era's Token-2022 deposit, and the current step's
 *  standard deposit, so the last row moves with MAINNET_RENT_STEP. */
export interface ExampleScan {
  readonly solTexts: readonly [string, string, string];
  readonly totalText: string;
}

function exampleScanAt(currentDeposit: number): ExampleScan {
  const rows = [
    cutAtSixDecimals(TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY),
    cutAtSixDecimals(rentEraDeposit(0, TOKEN_2022_ACCOUNT_DATA_LENGTH)),
    cutAtSixDecimals(currentDeposit),
  ];
  const solTexts: readonly [string, string, string] = [
    formatExampleSol(rows[0]),
    formatExampleSol(rows[1]),
    formatExampleSol(rows[2]),
  ];
  return Object.freeze({
    solTexts: Object.freeze(solTexts),
    totalText: formatExampleSol(rows[0] + rows[1] + rows[2]),
  });
}

export const EXAMPLE_SCAN: ExampleScan = exampleScanAt(
  TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT
);

/** Everything in this module that depends on the current step, built for
 *  the given step instead. Exported for one purpose: the activation-day
 *  dress rehearsal (tests/rentActivation.test.tsx) serves this object in
 *  place of the module's own exports, which is exactly what changing
 *  MAINNET_RENT_STEP does. Called with MAINNET_RENT_STEP it equals those
 *  exports. */
export function rentAtStep(currentStep: number) {
  const current = rentEraDeposit(currentStep, TOKEN_ACCOUNT_DATA_LENGTH);
  return Object.freeze({
    TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT: current,
    RENT_RANGE_LOW_TEXT: formatAboutSol(current),
    EXAMPLE_SCAN: exampleScanAt(current),
    estimateRentRange: (accountCount: number): [bigint, bigint] | null =>
      rentRangeFor(accountCount, current, TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY),
  });
}
