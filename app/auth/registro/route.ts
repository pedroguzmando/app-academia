import { NextResponse, type NextRequest } from 'next/server'
import { urlPropia } from '@/lib/url'
import { supabaseServer } from '@/lib/supabase/server'
import { sitioDe, volver, rechazar, correoValido, idiomaPreferido } from '@/lib/sitio'

/** Crear cuenta de estudiante desde la tarjeta de Guzmán Academy. */
export async function POST(req: NextRequest) {
  const sitio = sitioDe(req)
  if (!sitio) return rechazar()
  const fd = await req.formData()
  if (String(fd.get('sitio_web') || '')) return volver(sitio, { modo: 'crear', ok: 'registro' })
  const nombre = String(fd.get('nombre') || '').trim().slice(0, 120)
  const telefono = String(fd.get('telefono') || '').trim().slice(0, 40)
  const email = String(fd.get('email') || '').trim().toLowerCase().slice(0, 160)
  const password = String(fd.get('password') || '')
  const vuelta = (error: string) => volver(sitio, { modo: 'crear', error, email })
  if (nombre.length < 2) return vuelta('nombre')
  if (!correoValido(email)) return vuelta('correo')
  if (password.length < 8) return vuelta('clave')

  const supabase = await supabaseServer()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nombre, telefono, idioma: await idiomaPreferido(fd) }, emailRedirectTo: urlPropia(req, '/auth/callback').toString() },
  })
  if (error) return vuelta(/registered|already/i.test(error.message) ? 'existe' : 'registro')
  // Si el proyecto no pide confirmar el correo, ya tiene sesión: directo al portal.
  if (data.session) return NextResponse.redirect(urlPropia(req, '/'), 303)
  return volver(sitio, { modo: 'entrar', ok: 'registro', email })
}
