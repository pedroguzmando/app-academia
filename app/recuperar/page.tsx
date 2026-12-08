import { RecuperarForm } from '../login/Forms'
import { AuthShell } from '@/components/AuthShell'

export const metadata = { title: 'Recuperar contraseña' }

export default function Recuperar() {
  return (
    <AuthShell titulo="¿Olvidaste tu contraseña?" sub="Escribe tu correo y te enviamos un enlace para crear una nueva.">
      <RecuperarForm />
    </AuthShell>
  )
}
