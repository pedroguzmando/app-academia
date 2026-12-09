import { redirect } from 'next/navigation'
import { academia } from '@/lib/sitio'
import { WEB_URL } from '@/lib/formato'

/** Crear cuenta ahora se hace en pedroguzman.do/guzman-academy. */
export default function Registro() {
  redirect(academia(WEB_URL, { modo: 'crear' }).toString())
}
