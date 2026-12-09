import { redirect } from 'next/navigation'
import { academia } from '@/lib/sitio'
import { WEB_URL } from '@/lib/formato'

/** Recuperar la contraseña ahora se hace en pedroguzman.do/guzman-academy. */
export default function Recuperar() {
  redirect(academia(WEB_URL, { modo: 'recuperar' }).toString())
}
