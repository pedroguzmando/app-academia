'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { exigirAccion } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'

export async function inscribirme(fd: FormData) {
  const yo = await exigirAccion()
  const programa_id = String(fd.get('programa_id') || '')
  const db = await supabaseServer()
  const { data: prog } = await db.from('programas').select('id,precio_usd').eq('id', programa_id).eq('publicado', true).maybeSingle()
  if (!prog || prog.precio_usd == null) return
  await db.from('inscripciones').insert({ estudiante_id: yo.id, programa_id, forma_pago: String(fd.get('forma_pago') || 'Pago único').slice(0, 40) })
  revalidatePath('/estudiante')
  redirect('/estudiante/pagos?nuevo=1')
}

export type EstadoPago = { ok?: string; error?: string }

/** El archivo ya subió directo del navegador a Storage (carpeta del estudiante); aquí se registra el pago. */
export async function registrarPago(_p: EstadoPago, fd: FormData): Promise<EstadoPago> {
  const yo = await exigirAccion()
  const inscripcion_id = String(fd.get('inscripcion_id') || '')
  const montoN = Number(fd.get('monto'))
  const moneda = fd.get('moneda') === 'DOP' ? 'DOP' : 'USD'
  const metodo = ['transferencia', 'efectivo', 'paypal'].includes(String(fd.get('metodo'))) ? String(fd.get('metodo')) : 'transferencia'
  const path = String(fd.get('comprobante_path') || '')
  if (!inscripcion_id) return { error: 'Elige el programa que estás pagando.' }
  if (!(montoN > 0)) return { error: 'Escribe el monto que pagaste.' }
  if (!path.startsWith(yo.id + '/')) return { error: 'Sube la foto o el PDF del comprobante.' }
  const db = await supabaseServer()
  const { error } = await db.from('pagos').insert({ inscripcion_id, estudiante_id: yo.id, monto: montoN, moneda, metodo, comprobante_path: path, nota: String(fd.get('nota') || '').slice(0, 300) || null })
  if (error) return { error: 'No pudimos registrar el pago. Inténtalo de nuevo.' }
  revalidatePath('/estudiante/pagos')
  return { ok: 'Recibimos tu comprobante. Te avisamos cuando lo validemos (normalmente el mismo día).' }
}

export async function marcarLeccion(fd: FormData) {
  const yo = await exigirAccion()
  const leccion_id = String(fd.get('leccion_id') || '')
  const hecha = fd.get('hecha') === '1'
  const db = await supabaseServer()
  if (hecha) await db.from('progreso').delete().eq('estudiante_id', yo.id).eq('leccion_id', leccion_id)
  else await db.from('progreso').insert({ estudiante_id: yo.id, leccion_id })
  revalidatePath('/estudiante', 'layout')
}
