'use server'
import { redirect } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'

export type EstadoAuth = { error?: string; ok?: string }

/** Entrar, crear cuenta y recuperar la contraseña viven ahora en pedroguzman.do/guzman-academy (ver app/auth/*). */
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
