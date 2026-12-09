import { redirect } from 'next/navigation'
import { academia } from '@/lib/sitio'
import { WEB_URL } from '@/lib/formato'

/** El login ahora vive en pedroguzman.do/guzman-academy. Esta dirección queda solo para no romper enlaces viejos. */
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams
  const next = sp.next && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : undefined
  redirect(academia(WEB_URL, { error: sp.error, next }).toString())
}
