import { NextResponse, type NextRequest } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import { academia } from '@/lib/sitio'
import { WEB_URL } from '@/lib/formato'

/** Cerrar sesión y volver a la página de Guzmán Academy (donde está el login). */
export async function POST(_req: NextRequest) {
  const supabase = await supabaseServer()
  await supabase.auth.signOut()
  return NextResponse.redirect(academia(WEB_URL, { ok: 'salir' }), 303)
}
