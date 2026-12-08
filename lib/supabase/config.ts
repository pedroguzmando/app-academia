/** true cuando el proyecto tiene las variables de Supabase (Vercel › Settings › Environment Variables). */
export function hayBase() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
}
