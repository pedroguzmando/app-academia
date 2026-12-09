import Link from 'next/link'
import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { BioCard, type BioEnlace, type BioPerfil } from '@/components/BioCard'
import { Icon, ICONOS_BIO } from '@/components/Icon'
import { fecha, hora, WEB_URL } from '@/lib/formato'
import { borrarEnlace, crearPost, estadoPost, guardarEnlace, guardarPerfilBio, moverEnlace, visibleEnlace } from './actions'

export const metadata = { title: 'Marketing' }

const ICN: Record<string, string> = { cal: 'Calendario', cap: 'Academia', wa: 'WhatsApp', mic: 'Podcast', ig: 'Instagram', star: 'Destacado', mail: 'Correo', play: 'Video', pen: 'Blog', link: 'Enlace', in: 'LinkedIn' }

function FormEnlace({ e }: { e?: BioEnlace }) {
  return (
    <form action={guardarEnlace}>
      {e ? <input type="hidden" name="id" value={e.id} /> : null}
      <div className="g2">
        <div className="fld"><label>Texto del botón</label><input name="texto" maxLength={48} defaultValue={e?.texto} placeholder="Agenda tu diagnóstico" required /></div>
        <div className="fld"><label>Enlace</label><input name="url" defaultValue={e?.url} placeholder="https://… o /programas" required /></div>
      </div>
      <div className="fld"><label>Ícono</label>
        <select name="icono" defaultValue={e?.icono ?? 'link'}>{ICONOS_BIO.map((k) => <option key={k} value={k}>{ICN[k]}</option>)}</select>
      </div>
      <label className="check" style={{ marginTop: 12 }}><input type="checkbox" name="destacado" defaultChecked={e?.destacado} />Destacar en verde</label>
      <button className="btn btn-green btn-sm" style={{ marginTop: 12 }}>{e ? 'Guardar cambios' : 'Agregar botón'}</button>
    </form>
  )
}

export default async function Marketing({ searchParams }: { searchParams: Promise<{ tab?: string; ig?: string }> }) {
  await exigir(['ventas', 'soporte'])
  const sp = await searchParams
  const tab = sp.tab === 'instagram' ? 'instagram' : 'enlaces'
  return (
    <>
      <div className="ph"><div><h1>Marketing</h1><span className="s">Herramientas para dar a conocer a Pedro y a Guzmán Academy.</span></div></div>
      <nav className="tabs" role="tablist">
        <Link href="/panel/marketing" className={tab === 'enlaces' ? 'on' : ''} role="tab"><Icon n="link" />Enlaces</Link>
        <Link href="/panel/marketing?tab=instagram" className={tab === 'instagram' ? 'on' : ''} role="tab"><Icon n="ig" />Instagram</Link>
      </nav>
      {tab === 'enlaces' ? <Enlaces /> : <Instagram estado={sp.ig} />}
    </>
  )
}

async function Enlaces() {
  const db = await supabaseServer()
  const [{ data: perfil }, { data: enlaces }] = await Promise.all([
    db.from('bio_perfil').select('*').eq('id', 1).maybeSingle(),
    db.from('bio_enlaces').select('*').order('orden'),
  ])
  const p = (perfil ?? { titulo: 'Pedro Guzmán', bio: '', foto: 'pedro', tema: 'oscuro', vistas: 0 }) as BioPerfil
  const lista = (enlaces ?? []) as BioEnlace[]
  const clics = lista.reduce((a, e) => a + Number(e.clics ?? 0), 0)
  const vistas = Number(p.vistas ?? 0)
  const url = WEB_URL.replace(/^https?:\/\//, '') + '/bio'

  return (
    <div className="split">
      <div className="stack">
        <div className="box">
          <div className="row wrap">
            <b className="muted" style={{ fontSize: 13.5 }}>Tu página de enlaces</b>
            <span className="inp" style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', background: 'var(--grey)', fontWeight: 700 }}>{url}</span>
            <a className="btn btn-out btn-sm" href={`${WEB_URL}/bio`} target="_blank" rel="noopener"><Icon n="ext" s={16} />Abrir</a>
          </div>
          <div className="kpis" style={{ marginTop: 14, marginBottom: 0 }}>
            <div className="kpi"><span>Visitas</span><b>{vistas}</b></div>
            <div className="kpi"><span>Clics</span><b>{clics}</b></div>
            <div className="kpi"><span>Clics por visita</span><b>{vistas ? Math.round((clics * 100) / vistas) : 0}%</b></div>
          </div>
          <p className="muted" style={{ fontSize: 12.5, marginTop: 10 }}>Ponla en la bio de Instagram. Lo que guardes aquí sale en la página al instante, en cualquier teléfono.</p>
        </div>

        <form action={guardarPerfilBio} className="box">
          <div className="bh"><h3>Perfil</h3></div>
          <div className="g2">
            <div className="fld"><label htmlFor="bt">Título</label><input id="bt" name="titulo" maxLength={40} defaultValue={p.titulo} /></div>
            <div className="fld"><label htmlFor="bf">Foto</label><select id="bf" name="foto" defaultValue={p.foto}><option value="pedro">Foto de Pedro</option><option value="logo">Logo de la Academia</option></select></div>
          </div>
          <div className="fld"><label htmlFor="bb">Bio</label><textarea id="bb" name="bio" maxLength={160} defaultValue={p.bio} /><small>Máximo 160 caracteres.</small></div>
          <div className="fld"><label htmlFor="bm">Tema</label><select id="bm" name="tema" defaultValue={p.tema}><option value="oscuro">Oscuro</option><option value="claro">Claro</option></select></div>
          <button className="btn btn-green" style={{ marginTop: 14 }}>Guardar perfil</button>
        </form>

        <div className="box">
          <div className="bh"><h3>Botones</h3></div>
          <div className="list">
            {lista.map((e, i) => (
              <div key={e.id} className="li" style={{ flexWrap: 'wrap', opacity: e.visible ? 1 : 0.6 }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <form action={moverEnlace}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="dir" value="arriba" /><button className="lnk" disabled={i === 0} aria-label="Subir"><Icon n="up" s={16} /></button></form>
                  <form action={moverEnlace}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="dir" value="abajo" /><button className="lnk" disabled={i === lista.length - 1} aria-label="Bajar"><Icon n="down" s={16} /></button></form>
                </div>
                <span style={{ width: 42, height: 42, borderRadius: 10, background: 'var(--mint-2)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon n={e.icono} /></span>
                <div className="t"><b>{e.texto} {e.destacado ? <span className="tag t-ok">Destacado</span> : null}</b><span>{e.url}</span></div>
                <span className="muted" style={{ fontWeight: 700, fontSize: 13 }}>{Number(e.clics ?? 0)} clics</span>
                <form action={visibleEnlace}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="visible" value={e.visible ? '0' : '1'} /><button className={'btn btn-sm ' + (e.visible ? 'btn-out' : 'btn-navy')}>{e.visible ? 'Ocultar' : 'Mostrar'}</button></form>
                <form action={borrarEnlace}><input type="hidden" name="id" value={e.id} /><button className="btn btn-bad btn-sm" aria-label={`Eliminar ${e.texto}`}><Icon n="trash" s={16} /></button></form>
                <details style={{ flexBasis: '100%' }}><summary className="lnk" style={{ cursor: 'pointer', fontSize: 13 }}>Editar</summary><FormEnlace e={e} /></details>
              </div>
            ))}
            {!lista.length ? <p className="empty">No hay botones todavía.</p> : null}
          </div>
          <details style={{ marginTop: 12 }}><summary className="btn btn-green btn-sm" style={{ listStyle: 'none' }}>+ Agregar botón</summary><FormEnlace /></details>
        </div>
      </div>
      <div className="sticky">
        <div className="row between" style={{ marginBottom: 10 }}><b className="muted" style={{ font: '800 12px var(--head)', letterSpacing: '.12em' }}>VISTA PREVIA</b><a className="lnk" href={`${WEB_URL}/bio`} target="_blank" rel="noopener">Ver en vivo →</a></div>
        <div className="phone"><div><BioCard perfil={p} enlaces={lista} preview hrefDe={(e) => e.url} /></div></div>
      </div>
    </div>
  )
}

const FORMATO: Record<string, [string, string]> = { post: ['Post', '#001A35'], carrusel: ['Carrusel', '#1F9160'], reel: ['Reel', '#C837AB'], historia: ['Historia', '#E07A1F'] }
const PILAR: Record<string, string> = { frase: 'Frase del coach', tip: 'Tip de ventas', reel: 'Reel de objeción', podcast: 'Influencia, el podcast', testimonio: 'Testimonio', academia: 'Academia' }
const ESTADOS: [string, string][] = [['por_publicar', 'Por publicar'], ['programado', 'Programados'], ['publicado', 'Publicados'], ['descartado', 'Descartados']]

async function Instagram({ estado }: { estado?: string }) {
  const e = ESTADOS.some(([v]) => v === estado) ? estado! : 'por_publicar'
  const db = await supabaseServer()
  const { data } = await db.from('ig_posts').select('*').order(e === 'programado' ? 'programado_para' : 'created_at', { ascending: e === 'programado' }).limit(200)
  type Post = { id: string; titulo: string; pilar: string; formato: string; caption: string | null; fuente: string | null; estado: string; programado_para: string | null; publicado_at: string | null }
  const todos = (data ?? []) as Post[]
  const lista = todos.filter((p) => p.estado === e)
  return (
    <>
      <p className="alert ok" style={{ marginTop: 0 }}>Organiza tus publicaciones en el calendario y apruébalas antes de que salgan. Cuando publiques un post en Instagram, toca «Marcar publicado» para llevar el registro. Pronto podrán publicarse solas en tu cuenta, a la hora que programes.</p>
      <div className="split s340" style={{ marginTop: 14 }}>
        <div>
          <nav className="tabs">
            {ESTADOS.map(([v, l]) => <Link key={v} href={`/panel/marketing?tab=instagram&ig=${v}`} className={e === v ? 'on' : ''}>{l} <span className="tag">{todos.filter((p) => p.estado === v).length}</span></Link>)}
          </nav>
          <div className="stack">
            {lista.map((p) => (
              <div className="box" key={p.id}>
                <div className="row wrap between">
                  <div className="row wrap" style={{ gap: 8 }}>
                    <span className="tag" style={{ background: FORMATO[p.formato]?.[1], color: '#fff' }}>{FORMATO[p.formato]?.[0]}</span>
                    <span className="muted" style={{ fontSize: 13 }}>{PILAR[p.pilar]}{p.fuente ? ` · desde ${p.fuente}` : ''}</span>
                  </div>
                  {p.programado_para ? <span className="tag t-ok">{fecha(p.programado_para)} · {hora(p.programado_para)}</span> : null}
                </div>
                <b style={{ display: 'block', color: 'var(--ink)', fontSize: 17, marginTop: 8 }}>{p.titulo}</b>
                {p.caption ? <p style={{ fontSize: 14, marginTop: 6, whiteSpace: 'pre-wrap' }}>{p.caption}</p> : null}
                <div className="row wrap" style={{ marginTop: 12 }}>
                  {p.estado === 'por_publicar' || p.estado === 'programado' ? (
                    <form action={estadoPost} className="row wrap">
                      <input type="hidden" name="id" value={p.id} />
                      <input type="datetime-local" name="programado_para" className="inp" style={{ width: 210, minHeight: 36 }} aria-label="Fecha y hora" />
                      <button className="btn btn-green btn-sm" name="estado" value="programado">{p.estado === 'programado' ? 'Reprogramar' : 'Aprobar y programar'}</button>
                      <button className="btn btn-navy btn-sm" name="estado" value="publicado">Marcar publicado</button>
                      <button className="btn btn-bad btn-sm" name="estado" value="descartado">Descartar</button>
                    </form>
                  ) : p.estado === 'descartado' ? (
                    <form action={estadoPost}><input type="hidden" name="id" value={p.id} /><button className="btn btn-out btn-sm" name="estado" value="por_publicar">Recuperar</button></form>
                  ) : <span className="tag t-ok">Publicado {p.publicado_at ? fecha(p.publicado_at) : ''}</span>}
                </div>
              </div>
            ))}
            {!lista.length ? <p className="box empty">No hay posts en esta lista.</p> : null}
          </div>
        </div>
        <form action={crearPost} className="box">
          <div className="bh"><h3>Nueva idea de post</h3></div>
          <div className="fld"><label htmlFor="it">Título o gancho</label><input id="it" name="titulo" required placeholder="«Una objeción no es un NO»" /></div>
          <div className="g2">
            <div className="fld"><label htmlFor="if">Formato</label><select id="if" name="formato">{Object.entries(FORMATO).map(([v, [l]]) => <option key={v} value={v}>{l}</option>)}</select></div>
            <div className="fld"><label htmlFor="ip">Pilar</label><select id="ip" name="pilar">{Object.entries(PILAR).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          </div>
          <div className="fld"><label htmlFor="ic">Texto del post</label><textarea id="ic" name="caption" /></div>
          <div className="fld"><label htmlFor="iu">Fuente</label><select id="iu" name="fuente"><option value="">Idea propia</option><option>Blog</option><option>Podcast</option><option>Testimonios</option></select></div>
          <div className="fld"><label htmlFor="iw">Programar para (opcional)</label><input id="iw" name="programado_para" type="datetime-local" /></div>
          <button className="btn btn-green btn-block" style={{ marginTop: 14 }}>Guardar idea</button>
        </form>
      </div>
    </>
  )
}
