// Compatibility shim — all former supabase.ts consumers continue to work unchanged.
// Real implementation is now in ./auth.ts (BetterAuth) and ./db.ts (Neon postgres).

export { supabase } from './auth'
export type { Case, Event, Document, Highlight, Exhibit } from './db'
