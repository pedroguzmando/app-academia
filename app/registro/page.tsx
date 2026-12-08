import { RegistroForm } from '../login/Forms'
import { AuthShell } from '@/components/AuthShell'

export const metadata = { title: 'Crear cuenta' }

export default function Registro() {
  return (
    <AuthShell titulo="Crea tu cuenta" sub="Para inscribirte en un programa y seguir tus clases.">
      <RegistroForm />
    </AuthShell>
  )
}
