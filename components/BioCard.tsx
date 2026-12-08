import { Icon } from './Icon'

export type BioPerfil = { titulo: string; bio: string; foto: 'pedro' | 'logo'; tema: 'oscuro' | 'claro'; vistas?: number }
export type BioEnlace = { id: string; texto: string; url: string; icono: string; visible: boolean; destacado: boolean; orden: number; clics?: number }

/** Tarjeta de la página de enlaces. La usan /bio (sitio) y la vista previa del panel. */
export function BioCard({ perfil, enlaces, preview, hrefDe }: {
  perfil: BioPerfil
  enlaces: BioEnlace[]
  preview?: boolean
  hrefDe: (e: BioEnlace) => string
}) {
  const vis = enlaces.filter((e) => e.visible).sort((a, b) => a.orden - b.orden)
  const foto = perfil.foto === 'logo' ? '/img/logo_icon.png' : '/img/pedro_azul.jpg'
  return (
    <div className={'pgb' + (preview ? ' prev' : '')} data-tema={perfil.tema}>
      <div className="av"><span style={{ backgroundImage: `url(${foto})`, ...(perfil.foto === 'logo' ? { backgroundSize: '62%', backgroundRepeat: 'no-repeat' } : { backgroundSize: '180% auto', backgroundPosition: '50% 12%' }) }} /></div>
      <h1>{perfil.titulo || 'Pedro Guzmán'}</h1>
      <div className="hn">@pedroguzman.do</div>
      {perfil.bio ? <p className="bio">{perfil.bio}</p> : null}
      <div className="ls">
        {vis.length ? vis.map((e) => {
          const href = hrefDe(e)
          const ext = /^https?:/.test(e.url)
          return (
            <a key={e.id} className={'lk' + (e.destacado ? ' dest' : '')} href={href} {...(ext ? { target: '_blank', rel: 'noopener' } : {})} tabIndex={preview ? -1 : undefined}>
              <span className="i"><Icon n={e.icono} /></span>
              <span className="t">{e.texto}</span>
            </a>
          )
        }) : <div className="empty">Todavía no hay botones visibles.</div>}
      </div>
      <div className="soc">
        <a href="https://www.instagram.com/pedroguzman.do" target="_blank" rel="noopener" aria-label="Instagram"><Icon n="ig" s={19} /></a>
        <a href="https://wa.me/18292759800" target="_blank" rel="noopener" aria-label="WhatsApp"><Icon n="wa" s={19} /></a>
        <a href="mailto:info@guzman.academy" aria-label="Correo"><Icon n="mail" s={19} /></a>
      </div>
      <div className="ft">
        <b><img src="/img/logo_icon.png" alt="" width={20} height={20} />Guzmán Academy</b>
        <span>© {new Date().getFullYear()} | Millstone</span>
      </div>
    </div>
  )
}
