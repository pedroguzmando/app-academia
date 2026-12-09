import type { NextRequest } from 'next/server'
import { urlPropia } from '@/lib/url'
import { supabaseServer } from '@/lib/supabase/server'
import { sitioDe, volver, rechazar, correoValido, destinoSeguro } from '@/lib/sitio'

/** Entrar con un enlace por correo (sin contraseña) desde la tarjeta de Guzmán Academy. */
export async function POST(req: NextRequest) {
  const sitio = sitioDe(req)
  if (!sitio) return rechazar()
  const fd = await req.formData()
  const email = String(fd.get('email') || '').trim().toLowerCase().slice(0, 160)
  const next = destinoSeguro(fd.get('next'))
  if (!correoValido(email)) return volver(sitio, { modo: 'enlace', error: 'correo', email })
  const supabase = await supabaseServer()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: urlPropia(req, `/auth/callback?next=${encodeURIComponent(next)}`).toString() },
  })
  if (error) return volver(sitio, { modo: 'enlace', error: 'sin-cuenta', email })
  return volver(sitio, { modo: 'entrar', ok: 'enlace', email })
}
