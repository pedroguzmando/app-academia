'use server'
import { redirect } from 'next/navigation'
import { headers, cookies } from 'next/headers'
import { supabaseServer } from '@/lib/supabase/server'

export type EstadoAuth = { error?: string; ok?: string }

function destinoSeguro(n: FormDataEntryValue | null) {
  const s = String(n || '')
  return s.startsWith('/') && !s.startsWith('//') ? s : '/'
}

async function origen() {
  const h = await headers()
  const host = h.get('x-forwarded-host') || h.get('host') || 'app.pedroguzman.do'
  const proto = h.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

/**
 * Idioma de la persona para sus correos (se guarda en su cuenta como idioma: 'es' | 'en').
 * Orden: campo idioma del formulario, cookie pg_idioma (la pondrá el selector de idioma del sitio),
 * y si no, el idioma del navegador. Todo lo que no sea inglés queda en español.
 */
async function idiomaPreferido(fd: FormData): Promise<'es' | 'en'> {
  const campo = String(fd.get('idioma') || '')
  if (campo === 'en' || campo === 'es') return campo
  const c = (await cookies()).get('pg_idioma')?.value
  if (c === 'en' || c === 'es') return c
  const al = ((await headers()).get('accept-language') || '').trim().toLowerCase()
  return al.startsWith('en') ? 'en' : 'es'
}

export async function entrar(_p: EstadoAuth, fd: FormData): Promise<EstadoAuth> {
  const email = String(fd.get('email') || '').trim().toLowerCase()
  const password = String(fd.get('password') || '')
  if (!email || !password) return { error: 'Escribe tu correo y tu contraseña.' }
  const supabase = await supabaseServer()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === 'email_not_confirmed' || error.message.includes('confirm')) return { error: 'Confirma tu correo antes de entrar. Revisa tu bandeja.' }
    if (error.code === 'invalid_credentials' || error.message.includes('Invalid login')) return { error: 'Correo o contraseña incorrectos.' }
    return { error: `No pudimos iniciar tu sesión (${error.message}).` }
  }
  const destino = destinoSeguro(fd.get('next'))
  redirect(destino === '/login' ? '/' : destino)
}

export async function enlaceMagico(_p: EstadoAuth, fd: FormData): Promise<EstadoAuth> {
  const email = String(fd.get('email') || '').trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Escribe un correo válido.' }
  const supabase = await supabaseServer()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${await origen()}/auth/callback?next=${encodeURIComponent(destinoSeguro(fd.get('next')))}` },
  })
  if (error) return { error: 'No pudimos enviar el enlace. ¿Ya tienes cuenta? Si no, regístrate.' }
  return { ok: 'Te enviamos un enlace para entrar. Revisa tu correo.' }
}

export async function registrarse(_p: EstadoAuth, fd: FormData): Promise<EstadoAuth> {
  const nombre = String(fd.get('nombre') || '').trim().slice(0, 120)
  const telefono = String(fd.get('telefono') || '').trim().slice(0, 40)
  const email = String(fd.get('email') || '').trim().toLowerCase()
  const password = String(fd.get('password') || '')
  if (nombre.length < 2) return { error: 'Escribe tu nombre.' }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Escribe un correo válido.' }
  if (password.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres.' }
  const supabase = await supabaseServer()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nombre, telefono, idioma: await idiomaPreferido(fd) }, emailRedirectTo: `${await origen()}/auth/callback` },
  })
  if (error) return { error: error.message.includes('registered') ? 'Ese correo ya tiene cuenta. Entra con tu contraseña.' : 'No pudimos crear tu cuenta. Inténtalo de nuevo.' }
  if (data.session) redirect('/')
  return { ok: 'Cuenta creada. Te enviamos un correo para confirmarla.' }
}

export async function recuperarClave(_p: EstadoAuth, fd: FormData): Promise<EstadoAuth> {
  const email = String(fd.get('email') || '').trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Escribe un correo válido.' }
  const supabase = await supabaseServer()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origen()}/auth/callback?next=${encodeURIComponent('/nueva-clave')}`,
  })
  // Mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados.
  if (error && !/not found|no user/i.test(error.message)) return { error: 'No pudimos enviar el correo. Inténtalo en unos minutos.' }
  return { ok: 'Si ese correo tiene cuenta, te llegó un enlace para crear una contraseña nueva.' }
}

export async function nuevaClave(_p: EstadoAuth, fd: FormData): Promise<EstadoAuth> {
  const password = String(fd.get('password') || '')
  const repetir = String(fd.get('repetir') || '')
  if (password.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres.' }
  if (password !== repetir) return { error: 'Las dos contraseñas no coinciden.' }
  const supabase = await supabaseServer()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: /session|jwt|auth/i.test(error.message) ? 'El enlace venció. Pide uno nuevo.' : 'No pudimos guardar la contraseña. Prueba con otra.' }
  redirect('/')
}
