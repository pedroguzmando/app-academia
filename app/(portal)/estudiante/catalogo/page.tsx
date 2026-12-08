import Link from 'next/link'
import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { dinero, TIPO_PROG, WEB_URL } from '@/lib/formato'
import { inscribirme } from '../actions'

export const metadata = { title: 'Inscribirme' }

export default async function Catalogo() {
  const yo = await exigir()
  const db = await supabaseServer()
  const [{ data: progs }, { data: mias }] = await Promise.all([
    db.from('programas').select('id,slug,nombre,tipo,etiqueta,tagline,imagen,precio_usd,precio_ejemplo,formas_pago').eq('publicado', true).in('tipo', ['mentoria', 'curso', 'evento']).order('orden'),
    db.from('inscripciones').select('programa_id,estado').eq('estudiante_id', yo.id),
  ])
  const ya = new Map((mias ?? []).map((m) => [m.programa_id, m.estado]))
  return (
    <>
      <div className="ph"><div><h1>Inscribirme</h1><span className="s">Elige tu programa. Pagas por transferencia y subes el comprobante; al validarlo se abre tu contenido.</span></div></div>
      <div className="grid3">
        {(progs ?? []).map((p) => (
          <div className="box" key={p.id} style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {p.imagen ? <img src={p.imagen} alt="" style={{ height: 140, width: '100%', objectFit: 'cover' }} /> : null}
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              <span className="muted" style={{ font: '800 11px var(--head)', letterSpacing: '.12em', textTransform: 'uppercase' }}>{p.etiqueta ?? TIPO_PROG[p.tipo]}</span>
              <b style={{ font: '700 20px var(--serif)', color: 'var(--ink)' }}>{p.nombre}</b>
              <span className="muted" style={{ fontSize: 14 }}>{p.tagline}</span>
              <div className="row between" style={{ marginTop: 'auto', paddingTop: 10 }}>
                <span><b style={{ font: '800 20px var(--head)', color: 'var(--ink)' }}>{dinero(p.precio_usd)}</b>{p.precio_ejemplo ? <><br /><span className="ej">Precio de ejemplo</span></> : null}</span>
                {ya.has(p.id) ? <Link className="btn btn-out btn-sm" href="/estudiante">Ya inscrito</Link> : (
                  <form action={inscribirme} className="row">
                    <input type="hidden" name="programa_id" value={p.id} />
                    {(p.formas_pago ?? []).length > 1 ? <select name="forma_pago" className="inp" style={{ minHeight: 36, width: 120, fontSize: 13 }} aria-label="Forma de pago">{p.formas_pago.map((f: string) => <option key={f}>{f}</option>)}</select> : null}
                    <button className="btn btn-green btn-sm">Inscribirme</button>
                  </form>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>¿Para tu empresa? <a className="lnk" href={`${WEB_URL}/diagnostico?modo=empresa`}>Pide una cotización</a></p>
    </>
  )
}
