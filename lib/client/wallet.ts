import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk'
import { fund, type Sign } from '../chain'
import { PASSPHRASE } from '../config'
import { store, useStored } from './stored'

/**
 * Who is playing. Either a wallet from Stellar Wallets Kit, or a test wallet made here in the
 * browser, so that somebody without a Stellar wallet can still play. The test wallet's key is kept
 * in local storage, which is only fine because testnet money is worth nothing.
 */
export type Wallet = { address: string; via: { test: string } | { kit: string } }
const KEY = 'weekly-case:wallet'

export const useWallet = () => useStored<Wallet>(KEY)
export const disconnect = () => store(KEY, null)

async function kit(selectedWalletId?: string) {
  const [{ StellarWalletsKit }, { Networks }, { SwkAppDarkTheme }, { VarialModule }, { AlbedoModule }, { xBullModule }, { LobstrModule }, { RabetModule }, { HanaModule }] = await Promise.all([
    import('@creit.tech/stellar-wallets-kit/sdk'),
    import('@creit.tech/stellar-wallets-kit/types'),
    import('@creit.tech/stellar-wallets-kit/types'),
    import('@creit.tech/stellar-wallets-kit/modules/varial'),
    import('@creit.tech/stellar-wallets-kit/modules/albedo'),
    import('@creit.tech/stellar-wallets-kit/modules/xbull'),
    import('@creit.tech/stellar-wallets-kit/modules/lobstr'),
    import('@creit.tech/stellar-wallets-kit/modules/rabet'),
    import('@creit.tech/stellar-wallets-kit/modules/hana'),
  ])
  StellarWalletsKit.init({
    modules: [new VarialModule(), new AlbedoModule(), new xBullModule(), new LobstrModule(), new RabetModule(), new HanaModule()],
    network: Networks.TESTNET,
    theme: SwkAppDarkTheme,
    selectedWalletId,
  })
  return StellarWalletsKit
}

export async function connect() {
  const wallets = await kit()
  const { address } = await wallets.authModal()
  store(KEY, { address, via: { kit: wallets.selectedModule.productId } } satisfies Wallet)
}

export async function makeTestWallet() {
  const keys = Keypair.random()
  await fund(keys.publicKey())
  store(KEY, { address: keys.publicKey(), via: { test: keys.secret() } } satisfies Wallet)
}

export const signWith = ({ address, via }: Wallet): Sign => async (unsigned) => {
  if ('test' in via) {
    const tx = TransactionBuilder.fromXDR(unsigned, PASSPHRASE)
    tx.sign(Keypair.fromSecret(via.test))
    return tx.toXDR()
  }
  const wallets = await kit(via.kit)
  return (await wallets.signTransaction(unsigned, { networkPassphrase: PASSPHRASE, address })).signedTxXdr
}

/** A sealed guess. The salt is only here: without it the guess cannot be opened, so it is stored before it is sent. */
export type Guess = { suspect: number; salt: string }
const guessKey = (id: number, address: string) => `weekly-case:guess:${id}:${address}`
export const useGuess = (id: number, address: string | undefined) => useStored<Guess>(guessKey(id, address ?? ''))
export const storeGuess = (id: number, address: string, guess: Guess) => store(guessKey(id, address), guess)
