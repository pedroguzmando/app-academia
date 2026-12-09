import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { supabaseServer } from './supabase/server'

export type Rol = 'direccion' | 'ventas' | 'contabilidad' | 'academica' | 'soporte' | 'profesor' | 'estudiante'

export type Perfil = {
  id: string
  email: string | null
  nombre: string
  telefono: string | null
  empresa: string | null
  rol: Rol
  avatar_url: string | null
}

export const ROLES: Record<Rol, string> = {
  direccion: 'Dirección',
  ventas: 'Ventas',
  contabilidad: 'Contabilidad',
  academica: 'Coordinación académica',
  soporte: 'Soporte',
  profesor: 'Profesor',
  estudiante: 'Estudiante',
}

export const EQUIPO: Rol[] = ['direccion', 'ventas', 'contabilidad', 'academica', 'soporte']

/** Secciones del panel y qué roles las ven (Dirección ve todo). */
export const SECCIONES: { grupo: string; items: { id: string; href: string; label: string; icon: string; roles: Rol[] }[] }[] = [
  { grupo: 'General', items: [
    { id: 'resumen', href: '/panel', label: 'Resumen del día', icon: 'grid', roles: ['ventas', 'contabilidad', 'academica', 'soporte'] },
    { id: 'agenda', href: '/panel/agenda', label: 'Agenda', icon: 'cal', roles: ['ventas', 'academica', 'soporte'] },
  ] },
  { grupo: 'Ventas', items: [
    { id: 'leads', href: '/panel/leads', label: 'Leads', icon: 'kanban', roles: ['ventas', 'soporte'] },
    { id: 'comprobantes', href: '/panel/comprobantes', label: 'Comprobantes', icon: 'inbox', roles: ['contabilidad', 'ventas', 'soporte'] },
  ] },
  { grupo: 'Academia', items: [
    { id: 'programas', href: '/panel/programas', label: 'Programas y cohortes', icon: 'cap', roles: ['academica', 'ventas'] },
    { id: 'estudiantes', href: '/panel/estudiantes', label: 'Estudiantes', icon: 'users', roles: ['ventas', 'contabilidad', 'academica', 'soporte'] },
  ] },
  { grupo: 'Finanzas', items: [
    { id: 'contabilidad', href: '/panel/contabilidad', label: 'Contabilidad', icon: 'money', roles: ['contabilidad'] },
  ] },
  { grupo: 'Comunidad', items: [
    { id: 'comunicados', href: '/panel/comunicados', label: 'Comunicados', icon: 'msg', roles: ['academica', 'ventas', 'soporte'] },
    { id: 'marketing', href: '/panel/marketing', label: 'Marketing', icon: 'mega', roles: ['ventas', 'soporte'] },
  ] },
  { grupo: 'Ajustes', items: [
    { id: 'usuarios', href: '/panel/usuarios', label: 'Usuarios y roles', icon: 'user', roles: [] },
  ] },
]

export function puedeVer(rol: Rol, roles: Rol[]) {
  return rol === 'direccion' || roles.includes(rol)
}

/** Perfil real de quien inició sesión (una sola consulta por request). */
export const miPerfilReal = cache(async (): Promise<Perfil | null> => {
  const supabase = await supabaseServer()
  const { data: claims } = await supabase.auth.getClaims()
  const uid = claims?.claims?.sub
  if (!uid) return null
  const { data } = await supabase.from('perfiles').select(CAMPOS).eq('id', uid).single()
  return (data as Perfil) ?? null
})

const CAMPOS = 'id,email,nombre,telefono,empresa,rol,avatar_url'
export const COOKIE_VISTA = 'pg_ver_como'

/**
 * «Ver como»: Dirección puede ver la plataforma con los ojos de un rol del equipo
 * (rol:ventas) o de una persona concreta (persona:<id>), en solo lectura.
 */
export type Vista = { tipo: 'rol'; rol: Rol } | { tipo: 'persona'; id: string } | { tipo: 'yo' }

export const vistaActiva = cache(async (): Promise<Vista | null> => {
  const real = await miPerfilReal()
  if (!real || real.rol !== 'direccion') return null
  const v = (await cookies()).get(COOKIE_VISTA)?.value || ''
  // Modo estudiante: Dirección usa su propia cuenta como estudiante (aquí sí se guardan cambios).
  if (v === 'yo:estudiante') return { tipo: 'yo' }
  const [tipo, valor] = v.split(':')
  if (tipo === 'rol' && valor && valor in ROLES && valor !== 'direccion') return { tipo: 'rol', rol: valor as Rol }
  if (tipo === 'persona' && /^[0-9a-f-]{36}$/i.test(valor || '')) return { tipo: 'persona', id: valor! }
  return null
})

export type PerfilEfectivo = Perfil & { real: Perfil; viendoComo: boolean; modoEstudiante: boolean }

/** Perfil con el que se pinta la plataforma: el real, o el de «Ver como». */
export const miPerfil = cache(async (): Promise<PerfilEfectivo | null> => {
  const real = await miPerfilReal()
  if (!real) return null
  const v = await vistaActiva()
  if (v?.tipo === 'yo') return { ...real, rol: 'estudiante', real, viendoComo: true, modoEstudiante: true }
  if (v?.tipo === 'rol') return { ...real, rol: v.rol, real, viendoComo: true, modoEstudiante: false }
  if (v?.tipo === 'persona') {
    const db = await supabaseServer()
    const { data } = await db.from('perfiles').select(CAMPOS).eq('id', v.id).maybeSingle()
    if (data) return { ...(data as Perfil), real, viendoComo: true, modoEstudiante: false }
  }
  return { ...real, real, viendoComo: false, modoEstudiante: false }
})

/** Para páginas: exige sesión y uno de los roles (según la vista activa). */
export async function exigir(roles?: Rol[]): Promise<PerfilEfectivo> {
  const p = await miPerfil()
  if (!p) redirect('/login')
  if (roles && !puedeVer(p.rol, roles)) redirect(portadaDe(p.rol))
  return p
}

/** Para acciones que cambian datos: siempre con el perfil real y nunca en «Ver como». */
export async function exigirAccion(roles?: Rol[]): Promise<Perfil> {
  const real = await miPerfilReal()
  if (!real) redirect('/login')
  const v = await vistaActiva()
  // En modo estudiante (su propia cuenta) se permiten las acciones de estudiante, que no piden rol.
  if (v && !(v.tipo === 'yo' && !roles)) throw new Error('VER_COMO_SOLO_LECTURA')
  if (roles && !puedeVer(real.rol, roles)) throw new Error('SIN_PERMISO')
  return real
}

export function portadaDe(rol: Rol) {
  if (rol === 'estudiante') return '/estudiante'
  if (rol === 'profesor') return '/profesor'
  return '/panel'
}
