import type { NextRequest } from 'next/server'
import { urlPropia } from '@/lib/url'
import { supabaseServer } from '@/lib/supabase/server'
import { sitioDe, volver, rechazar, correoValido } from '@/lib/sitio'

/** «¿Olvidaste tu contraseña?» desde la tarjeta de Guzmán Academy. El correo lleva a /nueva-clave en la app. */
export async function POST(req: NextRequest) {
  const sitio = sitioDe(req)
  if (!sitio) return rechazar()
  const fd = await req.formData()
  const email = String(fd.get('email') || '').trim().toLowerCase().slice(0, 160)
  if (!correoValido(email)) return volver(sitio, { modo: 'recuperar', error: 'correo', email })
  const supabase = await supabaseServer()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: urlPropia(req, `/auth/callback?next=${encodeURIComponent('/nueva-clave')}`).toString(),
  })
  // Mismo aviso exista o no la cuenta, para no revelar qué correos están registrados.
  if (error && !/not found|no user/i.test(error.message)) return volver(sitio, { modo: 'recuperar', error: 'envio', email })
  return volver(sitio, { modo: 'entrar', ok: 'recuperar', email })
}
