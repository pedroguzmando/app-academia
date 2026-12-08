import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/** Cliente de Supabase para Server Components, Server Actions y Route Handlers. */
export async function supabaseServer() {
  const store = await cookies()
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll() {
        return store.getAll()
      },
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // En un Server Component no se pueden escribir cookies; el proxy refresca la sesión.
        }
      },
    },
  })
}
