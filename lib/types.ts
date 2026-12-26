import type { Clue } from './story'

export type CaseView = {
  id: number
  seal: string
  /** Seconds since 1970, by the ledger's clock. */
  closes: number
  /** For each winner, in stroops. */
  prize: number
  left: number
  clue: { kind: Clue; text: string }
  /** Null until it is revealed on Stellar. */
  culprit: number | null
  ending: string | null
}
