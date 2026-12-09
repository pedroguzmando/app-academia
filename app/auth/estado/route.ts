import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { hayBase } from '@/lib/supabase/config'
import { supabaseServer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * Diagnóstico de sesión: /auth/estado
 * Muestra solo datos de quien lo abre (sin claves ni tokens) para saber por qué no entra.
 */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
  const out: Record<string, unknown> = {
    base_conectada: hayBase(),
    supabase_url: url.replace(/^(https:\/\/[a-z0-9]{4})[a-z0-9]+/, '$1…'),
    tipo_de_clave: clave.startsWith('sb_publishable_') ? 'publishable' : clave.startsWith('eyJ') ? 'anon (legacy)' : clave ? 'desconocida' : 'falta',
    cookies_de_sesion: (await cookies()).getAll().filter((c) => c.name.startsWith('sb-')).map((c) => c.name),
  }
  if (!hayBase()) return NextResponse.json(out)
  const supabase = await supabaseServer()
  const { data: claims, error: errClaims } = await supabase.auth.getClaims()
  out.sesion = claims?.claims ? { email: claims.claims.email, id: claims.claims.sub } : null
  if (errClaims) out.error_sesion = errClaims.message
  if (claims?.claims?.sub) {
    const { data, error } = await supabase.from('perfiles').select('email,rol').eq('id', claims.claims.sub).maybeSingle()
    out.perfil = data
    if (error) out.error_perfil = `${error.code || ''} ${error.message}`.trim()
  }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } })
}
