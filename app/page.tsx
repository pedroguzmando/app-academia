import { redirect } from 'next/navigation'
import { miPerfil, portadaDe } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'

export default async function Inicio() {
  const p = await miPerfil()
  if (p) redirect(portadaDe(p.rol))
  // Tiene sesión pero no perfil: avisar en el login en vez de devolverlo sin explicación.
  const { data } = await (await supabaseServer()).auth.getClaims()
  redirect(data?.claims ? '/login?error=perfil' : '/login')
}
