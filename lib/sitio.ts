import { NextResponse, type NextRequest } from 'next/server'
import { cookies, headers } from 'next/headers'
import { WEB_URL } from '@/lib/formato'
import { urlPropia } from '@/lib/url'

/**
 * El acceso a la plataforma vive en la página de Guzmán Academy del sitio (pedroguzman.do/guzman-academy).
 * Estas ayudas validan de dónde viene cada formulario y arman las vueltas a esa página.
 */
export const SITIOS = [WEB_URL, 'https://pedroguzman.do', 'https://www.pedroguzman.do', 'https://demo.pedroguzman.do', 'http://localhost:9100']
  .map((u) => u.replace(/\/$/, ''))

export type Modo = 'entrar' | 'crear' | 'recuperar' | 'enlace'

/** URL de la Academia con el modo de la tarjeta y los avisos. */
export function academia(base: string, p: { modo?: Modo; error?: string; ok?: string; email?: string; next?: string } = {}) {
  const u = new URL('/guzman-academy', base)
  for (const [k, v] of Object.entries(p)) if (v) u.searchParams.set(k, v)
  u.hash = 'entrar'
  return u
}

/** Origen permitido (protección CSRF) o null. */
export function sitioDe(req: NextRequest): string | null {
  const origen = (req.headers.get('origin') || '').replace(/\/$/, '')
  if (SITIOS.includes(origen)) return origen
  if (origen && origen === urlPropia(req, '/').origin) return WEB_URL.replace(/\/$/, '')
  return null
}

export const volver = (sitio: string, p: Parameters<typeof academia>[1]) => NextResponse.redirect(academia(sitio, p), 303)
export const rechazar = () => NextResponse.redirect(academia(WEB_URL), 303)

/** Solo rutas internas de la app. */
export function destinoSeguro(n: FormDataEntryValue | string | null | undefined) {
  const s = String(n || '')
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/login') ? s : '/'
}

export const correoValido = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)

/**
 * Idioma de la persona para sus correos (es | en): campo del formulario, cookie pg_idioma
 * (la pone el selector de idioma del sitio) o el idioma del navegador.
 */
export async function idiomaPreferido(fd: FormData): Promise<'es' | 'en'> {
  const campo = String(fd.get('idioma') || '')
  if (campo === 'en' || campo === 'es') return campo
  const c = (await cookies()).get('pg_idioma')?.value
  if (c === 'en' || c === 'es') return c
  const al = ((await headers()).get('accept-language') || '').trim().toLowerCase()
  return al.startsWith('en') ? 'en' : 'es'
}
