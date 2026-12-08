import type { NextRequest } from 'next/server'

/** URL absoluta en el mismo dominio por el que entró la persona (web. o app.). */
export function urlPropia(req: NextRequest, path: string) {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || req.nextUrl.host
  const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https')
  return new URL(path, `${proto}://${host}`)
}
