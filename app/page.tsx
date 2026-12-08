import { redirect } from 'next/navigation'
import { miPerfil, portadaDe } from '@/lib/auth'

export default async function Inicio() {
  const p = await miPerfil()
  redirect(p ? portadaDe(p.rol) : '/login')
}
