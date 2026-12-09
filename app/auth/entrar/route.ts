import { NextResponse, type NextRequest } from 'next/server'
import { urlPropia } from '@/lib/url'
import { supabaseServer } from '@/lib/supabase/server'
import { WEB_URL } from '@/lib/formato'

/**
 * Inicio de sesión que llega desde el formulario de Guzmán Academy en el sitio (pedroguzman.do/guzman-academy).
 * Así la persona entra sin pasar por la pantalla de login de la app.
 * Solo acepta formularios enviados desde el sitio de Pedro; si algo falla, vuelve a la Academia con el aviso.
 */
const SITIOS = [WEB_URL, 'https://pedroguzman.do', 'https://www.pedroguzman.do', 'https://demo.pedroguzman.do', 'http://localhost:9100']
  .map((u) => u.replace(/\/$/, ''))

function volver(origen: string, error: string, email = '') {
  const u = new URL('/guzman-academy', origen)
  u.searchParams.set('error', error)
  if (email) u.searchParams.set('email', email)
  u.hash = 'entrar'
  return NextResponse.redirect(u, 303)
}

export async function POST(req: NextRequest) {
  const origen = (req.headers.get('origin') || '').replace(/\/$/, '')
  // Protección CSRF: solo formularios del sitio de Pedro (o de la propia app).
  const propio = urlPropia(req, '/').origin
  if (!SITIOS.includes(origen) && origen !== propio) return NextResponse.redirect(urlPropia(req, '/login'), 303)
  const sitio = SITIOS.includes(origen) ? origen : WEB_URL

  const fd = await req.formData()
  const email = String(fd.get('email') || '').trim().toLowerCase().slice(0, 160)
  const password = String(fd.get('password') || '')
  if (String(fd.get('sitio_web') || '')) return volver(sitio, 'datos') // trampa para bots
  if (!email || !password) return volver(sitio, 'datos', email)

  const supabase = await supabaseServer()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    const confirmar = error.code === 'email_not_confirmed' || error.message.includes('confirm')
    return volver(sitio, confirmar ? 'confirmar' : 'credenciales', email)
  }
  return NextResponse.redirect(urlPropia(req, '/'), 303)
}
