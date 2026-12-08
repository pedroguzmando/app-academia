'use server'
import { revalidatePath } from 'next/cache'
import { exigirAccion } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { desdeLocalRD } from '@/lib/formato'
import { ICONOS_BIO } from '@/components/Icon'

const s = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? '').trim().slice(0, max)
const listo = () => { revalidatePath('/panel/marketing') }

export async function guardarPerfilBio(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const db = await supabaseServer()
  await db.from('bio_perfil').update({
    titulo: s(fd, 'titulo', 40) || 'Pedro Guzmán',
    bio: s(fd, 'bio', 160),
    foto: s(fd, 'foto') === 'logo' ? 'logo' : 'pedro',
    tema: s(fd, 'tema') === 'claro' ? 'claro' : 'oscuro',
    updated_at: new Date().toISOString(),
  }).eq('id', 1)
  listo()
}

export async function guardarEnlace(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const texto = s(fd, 'texto', 48), url = s(fd, 'url', 400)
  if (!texto || !url) return
  const icono = (ICONOS_BIO as readonly string[]).includes(s(fd, 'icono')) ? s(fd, 'icono') : 'link'
  const destacado = fd.get('destacado') === 'on'
  const db = await supabaseServer()
  if (destacado) await db.from('bio_enlaces').update({ destacado: false }).eq('destacado', true)
  const id = s(fd, 'id')
  if (id) {
    await db.from('bio_enlaces').update({ texto, url, icono, destacado }).eq('id', id)
  } else {
    const { data: ult } = await db.from('bio_enlaces').select('orden').order('orden', { ascending: false }).limit(1).maybeSingle()
    await db.from('bio_enlaces').insert({ texto, url, icono, destacado, orden: (ult?.orden ?? 0) + 1 })
  }
  listo()
}

export async function borrarEnlace(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const db = await supabaseServer()
  await db.from('bio_enlaces').delete().eq('id', s(fd, 'id'))
  listo()
}

export async function visibleEnlace(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const db = await supabaseServer()
  await db.from('bio_enlaces').update({ visible: s(fd, 'visible') === '1' }).eq('id', s(fd, 'id'))
  listo()
}

export async function moverEnlace(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const db = await supabaseServer()
  const { data } = await db.from('bio_enlaces').select('id,orden').order('orden')
  if (!data) return
  const i = data.findIndex((e) => e.id === s(fd, 'id'))
  const j = i + (s(fd, 'dir') === 'arriba' ? -1 : 1)
  if (i < 0 || j < 0 || j >= data.length) return
  const lista = [...data]
  ;[lista[i], lista[j]] = [lista[j]!, lista[i]!]
  await Promise.all(lista.map((e, k) => db.from('bio_enlaces').update({ orden: k + 1 }).eq('id', e.id)))
  listo()
}

// ---------- Instagram ----------
const PILARES = ['frase', 'tip', 'reel', 'podcast', 'testimonio', 'academia']
const FORMATOS = ['post', 'carrusel', 'reel', 'historia']

export async function crearPost(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const titulo = s(fd, 'titulo', 200)
  if (!titulo) return
  const db = await supabaseServer()
  const cuando = s(fd, 'programado_para', 30)
  await db.from('ig_posts').insert({
    titulo, caption: s(fd, 'caption', 2200) || null,
    pilar: PILARES.includes(s(fd, 'pilar')) ? s(fd, 'pilar') : 'tip',
    formato: FORMATOS.includes(s(fd, 'formato')) ? s(fd, 'formato') : 'post',
    fuente: s(fd, 'fuente', 40) || null,
    estado: cuando ? 'programado' : 'por_publicar',
    programado_para: cuando ? desdeLocalRD(cuando) : null,
  })
  listo()
}

export async function estadoPost(fd: FormData) {
  await exigirAccion(['ventas', 'soporte'])
  const estado = s(fd, 'estado')
  if (!['por_publicar', 'programado', 'publicado', 'descartado'].includes(estado)) return
  const cuando = s(fd, 'programado_para', 30)
  const db = await supabaseServer()
  await db.from('ig_posts').update({
    estado,
    ...(estado === 'programado' && cuando ? { programado_para: desdeLocalRD(cuando) } : {}),
    ...(estado === 'publicado' ? { publicado_at: new Date().toISOString() } : {}),
  }).eq('id', s(fd, 'id'))
  listo()
}
