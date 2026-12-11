// @vitest-environment jsdom

/**
 * Activation-day dress rehearsal for the rent era table.
 *
 * src/lib/rent.ts keeps one constant, MAINNET_RENT_STEP. The day a further
 * SIMD-0437 step activates on mainnet, that constant is the only code
 * that changes, and every current-step figure on the site follows from
 * it. This file performs that flip once, in a test: the hoisted mock
 * below serves rentAtStep(3) in place of the module's own step-dependent
 * exports, which is exactly what changing the constant does, and every
 * surface is rendered and read at step 3.
 *
 * It changes nothing the site shows today. The module is untouched, and
 * tests/rentEras.test.ts pins today's figures at the real step.
 *
 * The last describe is the honest list. Some sentences are the owner's
 * copy, they do not follow the constant, and they need a hand on the day.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { PublicKey, Connection, Transaction } from "@solana/web3.js";
import type React from "react";

// The flip: the same module, told the current step is 3.
vi.mock("@/lib/rent", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rent")>();
  return { ...actual, ...actual.rentAtStep(3) };
});

const mocks = vi.hoisted(() => ({
  wallet: {
    publicKey: null as PublicKey | null,
    signTransaction: null as null | ((tx: Transaction) => Promise<Transaction>),
    wallet: null,
    wallets: [] as unknown[],
    connect: vi.fn(),
    disconnect: vi.fn(),
    connecting: false,
    connected: false,
    select: vi.fn(),
  },
  scan: { loading: false, result: null, error: null, rescan: vi.fn() },
  conn: {
    getAccountInfo: vi.fn(),
    getLatestBlockhash: vi.fn(),
    sendRawTransaction: vi.fn(),
    simulateTransaction: vi.fn(),
  },
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useWallet: () => mocks.wallet,
  useConnection: () => ({ connection: mocks.conn as unknown as Connection }),
  ConnectionProvider: ({ children }: { children?: React.ReactNode }) =>
    children as React.ReactNode,
  WalletProvider: ({ children }: { children?: React.ReactNode }) =>
    children as React.ReactNode,
}));
vi.mock("@/hooks/useWalletScan", () => ({
  useWalletScan: () => mocks.scan,
}));
vi.mock("next/link", () => ({
  default: (props: { children?: unknown }) => props.children,
}));
vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "--font-geist-sans" }),
  Geist_Mono: () => ({ variable: "--font-geist-mono" }),
}));
vi.mock("@vercel/analytics/react", () => ({
  Analytics: () => null,
}));

import Home from "@/app/page";
import { metadata } from "@/app/layout";
import RandomTokensGuide from "@/app/guides/random-tokens/page";
import SolanaRentGuide from "@/app/guides/solana-rent/page";
import CloseTokenAccountsGuide from "@/app/guides/close-token-accounts/page";
import RentReductionGuide from "@/app/guides/rent-reduction/page";
import RepairTransactionGuide from "@/app/guides/repair-transaction/page";
import * as rent from "@/lib/rent";

afterEach(cleanup);

describe("activation day: the current mainnet step is 3", () => {
  it("has the module reading step 3, with nothing else changed", () => {
    expect(rent.TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT).toBe(754_475);
    expect(rent.RENT_RANGE_LOW_TEXT).toBe("0.00076");
    // The oldest era never moves.
    expect(rent.RENT_RANGE_HIGH_TEXT).toBe("0.00208");
    expect(rent.TOKEN_ACCOUNT_RENT_LAMPORTS_LEGACY).toBe(2_039_280);
  });

  it("moves the homepage rent range and its example scan", () => {
    render(<Home />);
    expect(
      screen.getByText(
        /Most empty token accounts hold about 0\.00076 to 0\.00208 SOL, depending on when they were created/
      )
    ).toBeTruthy();
    expect(screen.queryByText(/about 0\.00149 to 0\.00208/)).toBeNull();

    expect(screen.getAllByText(/recovers 0\.002039 SOL/).length).toBe(1);
    expect(screen.getAllByText(/recovers 0\.002074 SOL/).length).toBe(1);
    expect(screen.getAllByText(/recovers 0\.000754 SOL/).length).toBe(1);
    expect(screen.queryByText(/recovers 0\.001488 SOL/)).toBeNull();
    expect(
      screen.getByText(/0\.004867 SOL recoverable · 1 transaction/)
    ).toBeTruthy();
    expect(screen.queryByText(/0\.005601 SOL recoverable/)).toBeNull();
  });

  it("moves the Open Graph and Twitter descriptions", () => {
    expect(metadata.openGraph?.description).toBe(
      "Empty token accounts lock about 0.00076 to 0.00208 SOL each as rent. Close them in a few transactions you sign yourself. Non-custodial, 1% success fee."
    );
    expect(metadata.twitter?.description).toBe(
      "Empty token accounts lock about 0.00076 to 0.00208 SOL each as rent. Close them in a few transactions you sign yourself."
    );
  });

  it("moves the range on the three guides that state it", () => {
    cleanup();
    render(<CloseTokenAccountsGuide />);
    expect(
      screen.getByText(/about 0\.00076 to 0\.00208 SOL today/)
    ).toBeTruthy();

    cleanup();
    render(<SolanaRentGuide />);
    expect(
      screen.getByText(/holds about 0\.00076 to 0\.00208 SOL of rent/)
    ).toBeTruthy();

    cleanup();
    render(<RandomTokensGuide />);
    expect(
      screen.getByText(/between about 0\.00076 and 0\.00208 SOL/)
    ).toBeTruthy();
  });

  it("moves every 'created today' figure", () => {
    cleanup();
    render(<SolanaRentGuide />);
    expect(
      screen.getByText(/one created today holds 754,475 lamports, about 0\.00076 SOL/)
    ).toBeTruthy();
    // The older eras keep the deposits they were funded with.
    expect(
      screen.getByText(/that minimum is 2,039,280 lamports, about 0\.00204 SOL/)
    ).toBeTruthy();
    expect(
      screen.getByText(/holds 1,855,569 lamports, about 0\.00186 SOL/)
    ).toBeTruthy();

    cleanup();
    render(<RandomTokensGuide />);
    expect(
      screen.getByText(/newer ones hold 754,475 lamports/)
    ).toBeTruthy();

    cleanup();
    render(<RepairTransactionGuide />);
    expect(
      screen.getByText(
        /an empty token account created after the 2026 rent cuts holds 754,475 lamports/
      )
    ).toBeTruthy();
  });

  it("moves the calculator, at its default count and at a typed one", () => {
    cleanup();
    render(<SolanaRentGuide />);
    // The calculator keeps its two figures inside their own span, at
    // eight decimals: 754,475 lamports is 0.000754475 SOL, which reads
    // 0.00075448 there.
    expect(screen.getByText(/0\.00754475 and 0\.0203928 SOL/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/empty token accounts/i), {
      target: { value: "1" },
    });
    expect(screen.getByText(/0\.00075448 and 0\.00203928 SOL/)).toBeTruthy();
    expect(screen.queryByText(/0\.0148844/)).toBeNull();
  });
});

describe("the schedule table on the day step 3 activates", () => {
  it("shows the same six eras: the table does not depend on the current step", () => {
    render(<RentReductionGuide />);
    for (const deposit of [
      "2,039,280 lamports (0.00203928 SOL)",
      "1,855,569 lamports",
      "1,488,440 lamports (0.00148844 SOL)",
      "would be 754,475 lamports",
      "would be 387,346 lamports",
      "would be 203,928 lamports",
    ]) {
      expect(screen.getByText(deposit)).toBeTruthy();
    }
  });
});

describe("what does NOT follow the constant: the owner's copy", () => {
  // These sentences are true today. They are the owner's copy, so on
  // activation day they still read exactly as below, which makes them
  // stale until reworded. Each one needs the owner's word, and the
  // runbook lists them.
  it("still says two steps are live, and that step 3 is not switched on", () => {
    cleanup();
    render(<RentReductionGuide />);
    expect(
      screen.getByText(/Two steps are live as this page is written/)
    ).toBeTruthy();
    expect(
      screen.getByText("Step 2, current (chain-verified September 14, 2026)")
    ).toBeTruthy();
    expect(screen.getByText("Step 3, not yet switched on")).toBeTruthy();
    expect(
      screen.getByText(/Three steps remain scheduled by the proposal but not yet switched on/)
    ).toBeTruthy();
  });

  it("still states the step-2 excess of an oldest-era account", () => {
    cleanup();
    render(<RentReductionGuide />);
    expect(
      screen.getByText(/holds about 0\.00055 SOL more than the network now requires/)
    ).toBeTruthy();
  });

  it("still states the ten-account and twenty-account figures", () => {
    cleanup();
    render(<RandomTokensGuide />);
    expect(
      screen.getByText(/ten of these accounts, between about 0\.015 and 0\.02 SOL/)
    ).toBeTruthy();
    expect(
      screen.getByText(/Twenty, between about 0\.03 and 0\.04/)
    ).toBeTruthy();
  });

  // README.md line 7 carries the range as hand-written text. It cannot
  // import the table, so it is a hand edit on the day as well.
});
