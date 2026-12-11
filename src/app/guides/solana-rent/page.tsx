import type { Metadata } from "next";
import Link from "next/link";

import { RentCalculator } from "@/components/RentCalculator";
import { SiteHeader } from "@/components/SiteHeader";
import { GuideBreadcrumb, JsonLd } from "@/components/GuideBreadcrumb";
import { GuideToc } from "@/components/GuideToc";
import { pageMetadata } from "@/lib/pageMetadata";
import { guideSchema } from "@/lib/guideSchema";
import {
  RENT_RANGE_HIGH_TEXT,
  RENT_RANGE_LOW_TEXT,
  TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT,
  TOKEN_ACCOUNT_DATA_LENGTH,
  formatAboutSol,
  rentEraDeposit,
  withThousandsSeparators,
} from "@/lib/rent";

// The per-era figures in the first paragraph come from the era table
// (src/lib/rent.ts); none is typed here.
const OLDEST_DEPOSIT = rentEraDeposit(0, TOKEN_ACCOUNT_DATA_LENGTH);
const STEP_ONE_DEPOSIT = rentEraDeposit(1, TOKEN_ACCOUNT_DATA_LENGTH);

export const metadata: Metadata = pageMetadata({
  title: "What is Solana rent?",
  description:
    "Solana accounts hold a rent deposit that comes back to you when the account closes. A plain explanation with real numbers and a simple calculator.",
  path: "/guides/solana-rent",
});

const schema = guideSchema({
  title: "What is Solana rent?",
  description: metadata.description as string,
  path: "/guides/solana-rent",
  datePublished: "2026-09-03",
  dateModified: "2026-10-31",
});

export default function SolanaRentGuide() {
  return (
    <main className="flex flex-1 flex-col items-center px-6 py-16">
      <div className="w-full max-w-xl">
        <SiteHeader active="guides" />

        <GuideBreadcrumb title="What is Solana rent?" />

        <h1 className="mb-3 text-2xl font-semibold tracking-tight text-zinc-50">
          What is Solana rent?
        </h1>

        <GuideToc
          items={[
            { href: "#rent-is-a-deposit-not-a-fee", label: "Rent is a deposit, not a fee" },
            { href: "#where-the-number-comes-from", label: "Where the number comes from" },
            { href: "#getting-it-back", label: "Getting it back" },
          ]}
        />

        <div className="space-y-8 text-sm leading-relaxed text-zinc-300">
          <section>
            <h2 id="rent-is-a-deposit-not-a-fee" className="mb-2 text-lg font-semibold text-zinc-50">Rent is a deposit, not a fee</h2>
            <p>
              Solana charges for the space your accounts use on the chain. For
              token accounts, the network does not collect that rent a little
              at a time. Instead it requires a minimum balance sitting in the
              account, always enough to cover the storage. This is called
              rent-exempt. For a standard token account created before
              September 4, 2026, that minimum is{" "}
              {withThousandsSeparators(OLDEST_DEPOSIT)} lamports, about{" "}
              {formatAboutSol(OLDEST_DEPOSIT)} SOL. The network lowered the rate
              that day, and has lowered it again since. An account created
              after September 4 but before the most recent cut holds{" "}
              {withThousandsSeparators(STEP_ONE_DEPOSIT)} lamports, about{" "}
              {formatAboutSol(STEP_ONE_DEPOSIT)} SOL, and one created today
              holds {withThousandsSeparators(TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT)}{" "}
              lamports, about {formatAboutSol(TOKEN_ACCOUNT_RENT_LAMPORTS_CURRENT)}{" "}
              SOL.
            </p>
            <p className="mt-2">
              The important part: it is a deposit. It does not get spent while
              the account sits there. Close the account and the whole deposit
              comes back to the owner.
            </p>
          </section>

          <section>
            <h2 className="mb-3 font-medium text-zinc-100">
              Closing, in one picture
            </h2>
            <div className="grid gap-2 font-mono text-[11px] leading-relaxed">
              <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 text-zinc-300">
                <span className="text-zinc-400">Empty token account</span>
                <br />
                holds about {RENT_RANGE_LOW_TEXT} to {RENT_RANGE_HIGH_TEXT} SOL of rent
              </div>
              <div className="text-center text-zinc-400">↓</div>
              <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 text-zinc-300">
                <span className="text-zinc-400">closeAccount instruction</span>
                <br />
                one instruction, you sign it
              </div>
              <div className="text-center text-zinc-400">↓</div>
              <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 text-zinc-300">
                <span className="text-zinc-400">Your wallet</span>
                <br />
                the rent returns to you, same transaction
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-medium text-zinc-100">
              How much is locked in yours?
            </h2>
            <RentCalculator />
            <p className="mt-3">
              This is an estimate at the standard deposit. The scan shows your
              real number, because it reads your actual accounts.
            </p>
          </section>

          <section>
            <h2 id="where-the-number-comes-from" className="mb-2 text-lg font-semibold text-zinc-50">Where the number comes from</h2>
            <p>
              The deposit comes from a network parameter, lamports per byte,
              and the network lowers it from time to time. Mainnet lowered it
              on September 4, 2026, and lowered it again since. If it changes
              again, this page changes with it. The 2026 cuts are a five-step
              schedule, and accounts funded at the older, higher minimum now
              hold more than the network requires;{" "}
              <Link
                href="/guides/rent-reduction"
                className="underline underline-offset-2 hover:text-zinc-100"
              >
                the rent reduction page
              </Link>{" "}
              covers what that means and how the excess comes back.
            </p>
          </section>

          <section>
            <h2 id="getting-it-back" className="mb-2 text-lg font-semibold text-zinc-50">Getting it back</h2>
            <p>
              Closing an empty token account is one instruction. The rent goes
              to a destination address, normally your own wallet, and it lands
              in the same transaction that closes the account. The exact steps
              are in{" "}
              <Link
                href="/guides/close-token-accounts"
                className="underline underline-offset-2 hover:text-zinc-400"
              >
                how to close empty token accounts
              </Link>
              .
            </p>
          </section>

          <Link
            href="/"
            className="inline-block rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            Run the scan →
          </Link>
        </div>

        <footer className="mt-12 border-t border-zinc-900 pt-6 text-xs leading-relaxed text-zinc-400">
          <p>
            More:{" "}
            <Link
              href="/guides/random-tokens"
              className="underline underline-offset-2 hover:text-zinc-200"
            >
              Why do I have random tokens in my wallet?
            </Link>{" "}
            ·{" "}
            <Link
              href="/guides/close-token-accounts"
              className="underline underline-offset-2 hover:text-zinc-200"
            >
              How to close empty token accounts
            </Link>
          </p>
        </footer>
      </div>
      <JsonLd data={schema} />
    </main>
  );
}
