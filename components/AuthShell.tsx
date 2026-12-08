import { WEB_URL } from '@/lib/formato'

export function AuthShell({ titulo, sub, children }: { titulo: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="art" style={{ backgroundImage: 'url(/img/pedro_mentoria.jpg)' }}>
        <div>
          <img src="/img/logo_icon.png" alt="" width={52} height={52} style={{ marginBottom: 14 }} />
          <h2>Guzmán Academy</h2>
          <p style={{ color: '#C9D5E3', marginTop: 6 }}>Aprende, practica y vende con Pedro Guzmán.</p>
        </div>
      </div>
      <div className="frm">
        <div>
          <h1 style={{ font: '700 32px var(--serif)' }}>{titulo}</h1>
          <p className="muted" style={{ marginTop: 6 }}>{sub}</p>
          <div style={{ marginTop: 18 }}>{children}</div>
          <p className="muted" style={{ marginTop: 28, fontSize: 13 }}><a className="lnk" href={WEB_URL}>← Volver a pedroguzman.do</a></p>
        </div>
      </div>
    </div>
  )
}
