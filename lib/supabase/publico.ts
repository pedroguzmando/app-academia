import { createClient } from '@supabase/supabase-js'

/** Cliente anónimo para el sitio público (sin sesión ni cookies). */
export function supabasePublico() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
