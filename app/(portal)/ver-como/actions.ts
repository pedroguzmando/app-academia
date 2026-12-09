'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE_VISTA, miPerfilReal, portadaDe, ROLES, type Rol } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'

/** Activa «Ver como» (solo Dirección). */
export async function verComo(fd: FormData) {
  const real = await miPerfilReal()
  if (!real || real.rol !== 'direccion') redirect('/')
  const rol = String(fd.get('rol') || '')
  const persona = String(fd.get('persona') || '')
  const store = await cookies()
  const opts = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 4 }
  if (fd.get('yo') === 'estudiante') {
    // Su propia cuenta como estudiante: no es solo lectura, así que no se marca pg_vista.
    store.set(COOKIE_VISTA, 'yo:estudiante', opts)
    store.delete('pg_vista')
    redirect('/estudiante')
  }
  if (persona && /^[0-9a-f-]{36}$/i.test(persona)) {
    const db = await supabaseServer()
    const { data } = await db.from('perfiles').select('rol').eq('id', persona).maybeSingle()
    if (!data) redirect('/ver-como')
    store.set(COOKIE_VISTA, `persona:${persona}`, opts)
    store.set('pg_vista', '1', { ...opts, httpOnly: false })
    redirect(portadaDe(data.rol as Rol))
  }
  if (rol && rol in ROLES && rol !== 'direccion' && rol !== 'estudiante' && rol !== 'profesor') {
    store.set(COOKIE_VISTA, `rol:${rol}`, opts)
    store.set('pg_vista', '1', { ...opts, httpOnly: false })
    redirect('/panel')
  }
  redirect('/ver-como')
}

/** Vuelve a la vista propia. */
export async function salirVista() {
  const store = await cookies()
  store.delete(COOKIE_VISTA)
  store.delete('pg_vista')
  redirect('/panel')
}
