import { NextResponse, type NextRequest } from 'next/server'
import { urlPropia } from '@/lib/url'
import { supabaseServer } from '@/lib/supabase/server'

/** Vuelta desde el correo (confirmación o enlace mágico). */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')
  const n = req.nextUrl.searchParams.get('next') || '/'
  const next = n.startsWith('/') && !n.startsWith('//') ? n : '/'
  if (code) {
    const supabase = await supabaseServer()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(urlPropia(req, next))
  }
  return NextResponse.redirect(urlPropia(req, '/login?error=enlace'))
}
