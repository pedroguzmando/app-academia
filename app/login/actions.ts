'use server'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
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

export async function entrar(_p: EstadoAuth, fd: FormData): Promise<EstadoAuth> {
  const email = String(fd.get('email') || '').trim().toLowerCase()
  const password = String(fd.get('password') || '')
  if (!email || !password) return { error: 'Escribe tu correo y tu contraseña.' }
  const supabase = await supabaseServer()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: error.message.includes('confirm') ? 'Confirma tu correo antes de entrar. Revisa tu bandeja.' : 'Correo o contraseña incorrectos.' }
  redirect(destinoSeguro(fd.get('next')))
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
    options: { data: { nombre, telefono }, emailRedirectTo: `${await origen()}/auth/callback` },
  })
  if (error) return { error: error.message.includes('registered') ? 'Ese correo ya tiene cuenta. Entra con tu contraseña.' : 'No pudimos crear tu cuenta. Inténtalo de nuevo.' }
  if (data.session) redirect('/')
  return { ok: 'Cuenta creada. Te enviamos un correo para confirmarla.' }
}
