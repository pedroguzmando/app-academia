import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/AuthShell'
import { hayBase } from '@/lib/supabase/config'

export const metadata = { title: 'En preparación' }
export const dynamic = 'force-dynamic'

/** Se muestra mientras el proyecto no tiene las variables de Supabase. Al ponerlas, esta página manda al inicio. */
export default function SinConexion() {
  if (hayBase()) redirect('/')
  return (
    <AuthShell titulo="Estamos preparando tu portal" sub="La plataforma de Guzmán Academy está casi lista.">
      <p className="alert ok">Muy pronto podrás entrar aquí con tu cuenta para ver tus clases, tus pagos y tu progreso.</p>
    </AuthShell>
  )
}
