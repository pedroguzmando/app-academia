import { NextResponse, type NextRequest } from 'next/server'
import { urlPropia } from '@/lib/url'
import { supabaseServer } from '@/lib/supabase/server'
import { sitioDe, volver, rechazar, destinoSeguro } from '@/lib/sitio'

/** Iniciar sesión con contraseña desde la tarjeta de Guzmán Academy. Crea la sesión y abre el portal. */
export async function POST(req: NextRequest) {
  const sitio = sitioDe(req)
  if (!sitio) return rechazar()
  const fd = await req.formData()
  const email = String(fd.get('email') || '').trim().toLowerCase().slice(0, 160)
  const password = String(fd.get('password') || '')
  const next = destinoSeguro(fd.get('next'))
  if (String(fd.get('sitio_web') || '')) return volver(sitio, { error: 'datos' }) // trampa para bots
  if (!email || !password) return volver(sitio, { error: 'datos', email, next })

  const supabase = await supabaseServer()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    const confirmar = error.code === 'email_not_confirmed' || error.message.includes('confirm')
    return volver(sitio, { error: confirmar ? 'confirmar' : 'credenciales', email, next })
  }
  return NextResponse.redirect(urlPropia(req, next), 303)
}
