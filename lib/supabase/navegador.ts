import { createBrowserClient } from '@supabase/ssr'

/** Cliente de Supabase en el navegador (usa la sesión de las cookies). */
export function supabaseNavegador() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)
}
