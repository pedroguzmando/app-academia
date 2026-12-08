import { NuevaClaveForm } from '../login/Forms'
import { AuthShell } from '@/components/AuthShell'

export const metadata = { title: 'Contraseña nueva' }

/** Llega aquí desde el enlace del correo de recuperación (ya con sesión). Sin sesión, el proxy manda al login. */
export default function NuevaClave() {
  return (
    <AuthShell titulo="Crea tu contraseña nueva" sub="La usarás desde ahora para entrar a Guzmán Academy.">
      <NuevaClaveForm />
    </AuthShell>
  )
}
