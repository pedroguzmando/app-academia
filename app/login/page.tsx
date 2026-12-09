import { LoginForm } from './Forms'
import { AuthShell } from '@/components/AuthShell'

export const metadata = { title: 'Entrar' }

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams
  return (
    <AuthShell titulo="Entra a tu cuenta" sub="Estudiantes, profesores y equipo de Pedro.">
      {sp.error === 'perfil' ? (
        <p className="alert bad">Entraste, pero tu cuenta todavía no tiene perfil en la plataforma. Escríbele al equipo para activarla.</p>
      ) : sp.error ? <p className="alert bad">El enlace venció o ya se usó. Pide uno nuevo.</p> : null}
      <LoginForm next={sp.next && sp.next.startsWith('/') ? sp.next : '/'} />
    </AuthShell>
  )
}
