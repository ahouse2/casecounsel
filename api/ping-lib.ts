import type { VercelRequest, VercelResponse } from '@vercel/node'
import { planKeyFor } from './_lib/paypal'
export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.status(200).json({ ok: true, probe: 'lib', loaded: typeof planKeyFor })
}
