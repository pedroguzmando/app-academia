import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { hayBase } from '@/lib/supabase/config'

/** app.pedroguzman.do · refresca la sesión de Supabase y manda al login a quien no la tenga. */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname

  // Sin Supabase conectado todavía: en vez de un error 500, una página amable de "en preparación".
  if (!hayBase()) {
    if (path === '/sin-conexion') return NextResponse.next()
    return NextResponse.rewrite(new URL('/sin-conexion', request.url))
  }
  const response = NextResponse.next({ request })

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  const { data } = await supabase.auth.getClaims()
  const publica = path === '/login' || path === '/registro' || path === '/recuperar' || path.startsWith('/auth')
  if (!data?.claims && !publica) {
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host
    const proto = request.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https')
    const login = new URL('/login', `${proto}://${host}`)
    if (path !== '/') login.searchParams.set('next', path + request.nextUrl.search)
    return NextResponse.redirect(login)
  }
  // Ya tiene sesión y vuelve al login (por ejemplo con el botón Atrás): lo mandamos a su portada.
  // Se deja pasar /login?error=… para poder mostrar avisos (cuenta sin perfil, enlace vencido).
  const pantallaDeAcceso = path === '/login' || path === '/registro' || path === '/recuperar'
  if (data?.claims && pantallaDeAcceso && !request.nextUrl.searchParams.has('error')) {
    const destino = request.nextUrl.searchParams.get('next')
    const seguro = destino && destino.startsWith('/') && !destino.startsWith('//') && !destino.startsWith('/login') ? destino : '/'
    return NextResponse.redirect(new URL(seguro, request.url))
  }
  // Que el navegador no guarde estas pantallas: así Atrás vuelve a preguntar al servidor.
  if (pantallaDeAcceso) response.headers.set('Cache-Control', 'no-store, max-age=0')
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|img/|favicon.ico|manifest.webmanifest|robots.txt).*)'],
}
