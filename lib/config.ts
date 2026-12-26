import { Networks } from '@stellar/stellar-sdk'

/** Testnet only: the contract has not been audited. */
export const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID || 'CACSOY3NEAUFI6GNPOPRNQV7GCDBG346BTH4G32O3DXD4ROBL33ONU75'
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://soroban-testnet.stellar.org'
export const PASSPHRASE: string = Networks.TESTNET

const EXPLORER = 'https://stellar.expert/explorer/testnet'
export const contractUrl = `${EXPLORER}/contract/${CONTRACT_ID}`
export const txUrl = (hash: string) => `${EXPLORER}/tx/${hash}`

/** 1 XLM in the units the contract counts in. */
export const XLM = 10_000_000n
export const PRIZE = 10n * XLM
export const WINNERS = 3

/** How long a new case can stay open. The short one is for playing it through in one sitting. */
export const LENGTHS = { quick: 5 * 60, hour: 60 * 60, day: 24 * 60 * 60 } as const
export type Length = keyof typeof LENGTHS
export const LONGEST = LENGTHS.day
