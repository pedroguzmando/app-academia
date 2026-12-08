'use server'
import { revalidatePath } from 'next/cache'
import { exigirAccion, type Rol } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { desdeLocalRD } from '@/lib/formato'

const s = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? '').trim().slice(0, max)
const ROLES_VALIDOS: Rol[] = ['direccion', 'ventas', 'contabilidad', 'academica', 'soporte', 'profesor', 'estudiante']

// ---------- Leads ----------
export async function moverLead(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const estado = s(fd, 'estado')
  if (!['nuevo', 'contactado', 'agendado', 'inscrito', 'perdido'].includes(estado)) return
  const db = await supabaseServer()
  await db.from('leads').update({ estado }).eq('id', s(fd, 'id'))
  revalidatePath('/panel/leads'); revalidatePath('/panel')
}

export async function notaLead(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const db = await supabaseServer()
  await db.from('leads').update({ notas: s(fd, 'notas', 2000) || null }).eq('id', s(fd, 'id'))
  revalidatePath('/panel/leads')
}

export async function crearLead(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const nombre = s(fd, 'nombre', 120)
  if (!nombre) return
  const db = await supabaseServer()
  const { data } = await db.from('leads').insert({
    nombre, telefono: s(fd, 'telefono', 40) || null, email: s(fd, 'email', 160) || null,
    programa_slug: s(fd, 'programa', 60) || null, origen: s(fd, 'origen', 30) || 'whatsapp', modo: 'diagnostico',
  }).select('id').single()
  const notas = s(fd, 'notas', 2000)
  if (data && notas) await db.from('leads').update({ notas }).eq('id', data.id)
  revalidatePath('/panel/leads'); revalidatePath('/panel')
}

/** Convierte el lead en una cita de diagnóstico en la agenda. */
export async function agendarLead(fd: FormData) {
  const yo = await exigirAccion(['ventas', 'soporte'])
  const inicio = s(fd, 'inicio', 30)
  if (!inicio) return
  const db = await supabaseServer()
  const id = s(fd, 'id')
  const { data: lead } = await db.from('leads').select('nombre').eq('id', id).single()
  await db.from('sesiones').insert({ titulo: `Diagnóstico · ${lead?.nombre ?? 'Lead'}`, tipo: 'diagnostico', lead_id: id, inicio: desdeLocalRD(inicio), enlace: s(fd, 'enlace', 300) || null, profesor_id: yo.id })
  await db.from('leads').update({ estado: 'agendado' }).eq('id', id)
  revalidatePath('/panel/leads'); revalidatePath('/panel/agenda'); revalidatePath('/panel')
}

// ---------- Pagos ----------
export async function revisarPago(fd: FormData) {
  const yo = await exigirAccion(['contabilidad', 'soporte'])
  const estado = s(fd, 'estado')
  if (estado !== 'aprobado' && estado !== 'rechazado') return
  const db = await supabaseServer()
  await db.from('pagos').update({ estado, nota: s(fd, 'nota', 500) || null, revisado_por: yo.id, revisado_at: new Date().toISOString() }).eq('id', s(fd, 'id'))
  revalidatePath('/panel/comprobantes'); revalidatePath('/panel'); revalidatePath('/panel/contabilidad')
}

// ---------- Programas y cohortes ----------
export async function guardarPrograma(fd: FormData) {
  await exigirAccion(['academica'])
  const precio = s(fd, 'precio', 12)
  const db = await supabaseServer()
  await db.from('programas').update({
    precio_usd: precio === '' ? null : Math.max(0, Number(precio) || 0),
    precio_ejemplo: fd.get('precio_ejemplo') === 'on',
    publicado: fd.get('publicado') === 'on',
    acepta_tarjeta: fd.get('acepta_tarjeta') === 'on',
  }).eq('id', s(fd, 'id'))
  revalidatePath('/panel/programas')
}

export async function crearCohorte(fd: FormData) {
  await exigirAccion(['academica'])
  const nombre = s(fd, 'nombre', 80)
  if (!nombre) return
  const db = await supabaseServer()
  await db.from('cohortes').insert({
    programa_id: s(fd, 'programa_id'), nombre, inicio: s(fd, 'inicio', 10) || null, fin: s(fd, 'fin', 10) || null,
    profesor_id: s(fd, 'profesor_id') || null, cupo: Number(s(fd, 'cupo', 6)) || null,
  })
  revalidatePath('/panel/programas')
}

export async function asignarCohorte(fd: FormData) {
  await exigirAccion(['academica', 'ventas'])
  const db = await supabaseServer()
  await db.from('inscripciones').update({ cohorte_id: s(fd, 'cohorte_id') || null }).eq('id', s(fd, 'id'))
  revalidatePath('/panel/estudiantes')
}

export async function emitirCertificado(fd: FormData) {
  await exigirAccion(['academica'])
  const db = await supabaseServer()
  await db.from('certificados').upsert({ estudiante_id: s(fd, 'estudiante_id'), programa_id: s(fd, 'programa_id') }, { onConflict: 'estudiante_id,programa_id', ignoreDuplicates: true })
  await db.from('inscripciones').update({ estado: 'completada' }).eq('estudiante_id', s(fd, 'estudiante_id')).eq('programa_id', s(fd, 'programa_id'))
  revalidatePath('/panel/estudiantes')
}

// ---------- Agenda ----------
export async function crearSesion(fd: FormData) {
  await exigirAccion(['academica', 'ventas', 'soporte'])
  const titulo = s(fd, 'titulo', 140), inicio = s(fd, 'inicio', 30)
  if (!titulo || !inicio) return
  const tipo = s(fd, 'tipo')
  const db = await supabaseServer()
  await db.from('sesiones').insert({
    titulo, tipo: ['clase', 'diagnostico', 'mentoria', 'evento'].includes(tipo) ? tipo : 'clase',
    inicio: desdeLocalRD(inicio), cohorte_id: s(fd, 'cohorte_id') || null,
    profesor_id: s(fd, 'profesor_id') || null, enlace: s(fd, 'enlace', 300) || null,
  })
  revalidatePath('/panel/agenda'); revalidatePath('/panel')
}

export async function borrarSesion(fd: FormData) {
  await exigirAccion(['academica', 'ventas', 'soporte'])
  const db = await supabaseServer()
  await db.from('sesiones').delete().eq('id', s(fd, 'id'))
  revalidatePath('/panel/agenda'); revalidatePath('/panel')
}

// ---------- Comunicados ----------
export async function publicarComunicado(fd: FormData) {
  const yo = await exigirAccion(['academica', 'ventas', 'soporte'])
  const titulo = s(fd, 'titulo', 140), cuerpo = s(fd, 'cuerpo', 4000)
  if (!titulo || !cuerpo) return
  const db = await supabaseServer()
  await db.from('comunicados').insert({ titulo, cuerpo, programa_id: s(fd, 'programa_id') || null, autor_id: yo.id })
  revalidatePath('/panel/comunicados')
}

// ---------- Usuarios ----------
export async function cambiarRol(fd: FormData) {
  await exigirAccion([])
  const rol = s(fd, 'rol') as Rol
  if (!ROLES_VALIDOS.includes(rol)) return
  const db = await supabaseServer()
  await db.from('perfiles').update({ rol }).eq('id', s(fd, 'id'))
  revalidatePath('/panel/usuarios')
}

export async function guardarTasa(fd: FormData) {
  await exigirAccion([])
  const n = Number(s(fd, 'tasa', 10))
  if (!(n > 0)) return
  const db = await supabaseServer()
  await db.from('ajustes').upsert({ clave: 'tasa_dop', valor: n, updated_at: new Date().toISOString() })
  revalidatePath('/panel/usuarios')
}
