import 'server-only'
import { z } from 'zod'

const text = z.string().trim().transform((value) => value || undefined).optional()
const schema = z.object({
  /** Decides who did it, and seals it. Whoever has it can work out every answer. */
  CASE_SECRET: z.string().trim().min(32, 'CASE_SECRET needs at least 32 characters'),
  /** The testnet account that opens cases and pays the prizes in. */
  HOST_SECRET_KEY: z.string().trim().startsWith('S', 'HOST_SECRET_KEY should be a Stellar secret key'),
  LLM_BASE_URL: text,
  LLM_API_KEY: text,
  LLM_MODEL: text,
})

let read: z.infer<typeof schema> | undefined
/** Read on first use, so the app can be built without any secrets. */
export const env = () => (read ??= schema.parse(process.env))
