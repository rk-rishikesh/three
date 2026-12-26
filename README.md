# The Weekly Case

The Weekly Case is a mystery game in a town of AI residents. Something goes missing, players question the suspects and send a sealed guess.

Before the case opens, the culprit's name is hashed with a random secret and stored in a Stellar smart contract with the prize money. When the case closes, the name is revealed and the contract checks it against the seal. Players who guessed right claim a prize directly from the contract.

This proves that the answer was fixed before the first guess. It does not prove that the organiser kept it secret. Playing is free, and the demo uses testnet XLM, which has no value.

## On Stellar testnet

Contract: [`CACSOY3NEAUFI6GNPOPRNQV7GCDBG346BTH4G32O3DXD4ROBL33ONU75`](https://stellar.expert/explorer/testnet/contract/CACSOY3NEAUFI6GNPOPRNQV7GCDBG346BTH4G32O3DXD4ROBL33ONU75)

One whole case, number 769422584:

| Step | Transaction |
|---|---|
| Answer sealed, 30 XLM locked | [`ca0112349b40fae9b6cf4ae1c82520d2ed817aa2881ac92c7243c0dfdb6d5e1f`](https://stellar.expert/explorer/testnet/tx/ca0112349b40fae9b6cf4ae1c82520d2ed817aa2881ac92c7243c0dfdb6d5e1f) |
| A guess sealed | [`5d08275cfbb553c1a0c5c5ded0fdd022f53b5b502530681fb346d9c9e0e2b730`](https://stellar.expert/explorer/testnet/tx/5d08275cfbb553c1a0c5c5ded0fdd022f53b5b502530681fb346d9c9e0e2b730) |
| Another player's guess sealed | [`8d77a0c7669469cb8721e282e4aa6bea47c80a3f07db39309e29e8408008a689`](https://stellar.expert/explorer/testnet/tx/8d77a0c7669469cb8721e282e4aa6bea47c80a3f07db39309e29e8408008a689) |
| Answer revealed: Omar | [`bcb87de5299af35c76d897d3d1a056a849e602ba7f6a949b3d59e2aef693352c`](https://stellar.expert/explorer/testnet/tx/bcb87de5299af35c76d897d3d1a056a849e602ba7f6a949b3d59e2aef693352c) |
| Prize paid by the contract | [`7de7073bd76a20a9dce22be947e2ba20658d9119c87fdbc03c681bd2d5031380`](https://stellar.expert/explorer/testnet/tx/7de7073bd76a20a9dce22be947e2ba20658d9119c87fdbc03c681bd2d5031380) |

Every case page lists its own transactions, read straight from the network.

## Play it in five minutes

1. Open a 5-minute case on the front page. The answer is sealed on Stellar before the page loads.
2. Ask the suspects where they were, who they saw, and about the thing found on the step of the bus.
3. Choose "Play with a test wallet" (no extension needed) or connect your own, and seal your guess.
4. When the time is up, the envelope opens by itself. If you were right, claim your 10 XLM.

## Run it

Needs Node 24, pnpm, Rust 1.91 or newer, and stellar-cli 30 or newer. The contract only lets its host open cases, so you deploy your own copy.

```bash
git clone https://github.com/rk-rishikesh/three.git && cd three
pnpm install

rustup target add wasm32v1-none
stellar contract build
stellar keys generate my-host --network testnet --fund
stellar contract deploy \
  --wasm target/wasm32v1-none/release/weekly_case.wasm \
  --source-account my-host --network testnet \
  -- --host my-host --token "$(stellar contract id asset --asset native --network testnet)"

cp .env.example .env   # then fill in the three values below
pnpm dev
```

| In `.env` | |
|---|---|
| `NEXT_PUBLIC_CONTRACT_ID` | the ID that the deploy printed |
| `HOST_SECRET_KEY` | `stellar keys secret my-host` |
| `CASE_SECRET` | `openssl rand -hex 32` |

To let suspects answer in their own words, also set `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL` for any chat-completions endpoint. Without them the suspects answer from a script, the page says so, and the case can still be solved.

## Test it

```bash
cargo test        # the contract, including every refusal
pnpm test         # the seal, the story and the secrets
pnpm play         # one whole case on testnet, about a minute
```

## How it works

**The contract** is [contracts/weekly-case/src/lib.rs](contracts/weekly-case/src/lib.rs).

| Call | Who | What it refuses |
|---|---|---|
| `open` | the host | a case number used before, no prize, a closing time in the past |
| `guess` | a player | a late guess, a second guess |
| `reveal` | anyone | an early reveal, a name or secret that does not fit the seal |
| `claim` | a player | a wrong guess, a copied guess, a second payment, a claim when the prizes are gone |
| `refund` | the host | taking money back before the answer is revealed and winners have had 7 days |

The answer's seal is `sha256(secret, case, suspect)`. A guess is `sha256(secret, case, suspect, player's address)`, so a copied guess is worthless to anyone else. A host who never reveals the answer never gets the prize money back.

**Nobody can read the answer in this repository.** The case is written by hand with four possible truths ([lib/story.ts](lib/story.ts)). Which one is real is worked out from the case number and a secret that only the server has ([lib/server/truth.ts](lib/server/truth.ts)). There is no database.

**Nobody can talk it out of the suspects.** The AI is never told who did it, and the culprit gets the same prompt as when they are innocent. The case is solved by comparing what the suspects say. [tests/story.test.ts](tests/story.test.ts) checks that all four versions have exactly one solution.

## Limits

- The contract has not been audited. Testnet only.
- One person can play with several wallets. That is harmless with testnet XLM, and would need solving before real prizes.
- The salt of a guess is kept in the browser that sent it. Clearing the browser's storage before claiming loses the prize.
- Requests are limited per server process, so several servers each count on their own.

## What is new

Existing before this entry: the Spirits.world town, with its characters, their pictures and their chat. Built for it: the contract, the sealed guesses, the case, and this app.
