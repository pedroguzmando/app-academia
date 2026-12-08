import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { fecha, ESTADO_LEAD } from '@/lib/formato'
import { AutoSelect } from '@/components/AutoSelect'
import { Icon } from '@/components/Icon'
import { agendarLead, crearLead, moverLead, notaLead } from '../actions'

export const metadata = { title: 'Leads' }

type Lead = {
  id: string; nombre: string; email: string | null; telefono: string | null; empresa: string | null; programa_slug: string | null
  modo: string; mensaje: string | null; fecha_preferida: string | null; hora_preferida: string | null; origen: string; estado: string; notas: string | null; created_at: string
}
const COLS = ['nuevo', 'contactado', 'agendado', 'inscrito', 'perdido'] as const
const MODO: Record<string, string> = { diagnostico: 'Diagnóstico', inscripcion: 'Quiere inscribirse', empresa: 'Empresa', contacto: 'Contacto' }

export default async function Leads() {
  await exigir(['ventas', 'soporte'])
  const db = await supabaseServer()
  const [{ data }, { data: progs }] = await Promise.all([
    db.from('leads').select('*').order('created_at', { ascending: false }).limit(300),
    db.from('programas').select('slug,nombre').order('orden'),
  ])
  const leads = (data ?? []) as Lead[]
  const nombreProg = Object.fromEntries((progs ?? []).map((p) => [p.slug, p.nombre]))
  const wa = (t: string) => 'https://wa.me/' + (t.replace(/\D/g, '').length === 10 ? '1' : '') + t.replace(/\D/g, '')

  return (
    <>
      <div className="ph">
        <div><h1>Leads</h1><span className="s">Lo que llega del sitio, la página de enlaces, Instagram y WhatsApp.</span></div>
        <details className="box" style={{ padding: '10px 14px', minWidth: 280 }}>
          <summary className="lnk" style={{ cursor: 'pointer' }}>+ Agregar lead a mano</summary>
          <form action={crearLead}>
            <div className="fld"><label htmlFor="ln">Nombre</label><input id="ln" name="nombre" required /></div>
            <div className="fld"><label htmlFor="lt">WhatsApp</label><input id="lt" name="telefono" type="tel" /></div>
            <div className="fld"><label htmlFor="le">Correo</label><input id="le" name="email" type="email" /></div>
            <div className="fld"><label htmlFor="lp">Programa</label><select id="lp" name="programa"><option value="">Sin definir</option>{(progs ?? []).map((p) => <option key={p.slug} value={p.slug}>{p.nombre}</option>)}</select></div>
            <div className="fld"><label htmlFor="lo">Origen</label><select id="lo" name="origen"><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option><option value="referido">Referido</option><option value="evento">Evento</option></select></div>
            <div className="fld"><label htmlFor="lnn">Notas</label><textarea id="lnn" name="notas" /></div>
            <button className="btn btn-green btn-sm" style={{ marginTop: 12 }}>Guardar lead</button>
          </form>
        </details>
      </div>
      <div className="kanban">
        {COLS.map((c) => {
          const lista = leads.filter((l) => l.estado === c)
          return (
            <section className="col" key={c} aria-label={ESTADO_LEAD[c]}>
              <h4>{ESTADO_LEAD[c]}<span>{lista.length}</span></h4>
              {lista.map((l) => (
                <article className="lcard" key={l.id}>
                  <b>{l.nombre}</b>
                  <small>{MODO[l.modo] ?? l.modo} · {l.programa_slug ? nombreProg[l.programa_slug] ?? l.programa_slug : 'Sin programa'}</small>
                  <small>{l.origen} · {fecha(l.created_at)}{l.fecha_preferida ? ` · prefiere ${fecha(l.fecha_preferida + 'T12:00:00')}${l.hora_preferida ? `, ${l.hora_preferida.toLowerCase()}` : ''}` : ''}</small>
                  {l.empresa ? <small>Empresa: {l.empresa}</small> : null}
                  {l.mensaje ? <small style={{ color: 'var(--text)' }}>«{l.mensaje}»</small> : null}
                  <div className="row wrap" style={{ gap: 6 }}>
                    {l.telefono ? <a className="btn btn-green btn-sm" href={wa(l.telefono)} target="_blank" rel="noopener"><Icon n="wa" s={16} />WhatsApp</a> : null}
                    {l.email ? <a className="btn btn-out btn-sm" href={`mailto:${l.email}`}><Icon n="mail" s={16} />Correo</a> : null}
                  </div>
                  <AutoSelect action={moverLead} name="estado" value={l.estado} hidden={{ id: l.id }} label={`Estado de ${l.nombre}`} options={COLS.map((x) => [x, ESTADO_LEAD[x]!])} />
                  <details>
                    <summary className="lnk" style={{ cursor: 'pointer', fontSize: 13 }}>Notas y agendar</summary>
                    <form action={notaLead}>
                      <input type="hidden" name="id" value={l.id} />
                      <textarea name="notas" className="inp" defaultValue={l.notas ?? ''} style={{ marginTop: 8, minHeight: 70 }} aria-label="Notas" />
                      <button className="btn btn-out btn-sm" style={{ marginTop: 6 }}>Guardar nota</button>
                    </form>
                    <form action={agendarLead} style={{ marginTop: 10 }}>
                      <input type="hidden" name="id" value={l.id} />
                      <label className="muted" style={{ fontSize: 12.5 }}>Cita de diagnóstico<input name="inicio" type="datetime-local" className="inp" required /></label>
                      <input name="enlace" className="inp" placeholder="Enlace de Zoom o Meet (opcional)" style={{ marginTop: 6 }} />
                      <button className="btn btn-navy btn-sm" style={{ marginTop: 6 }}>Agendar</button>
                    </form>
                  </details>
                </article>
              ))}
              {!lista.length ? <p className="muted" style={{ fontSize: 13, textAlign: 'center' }}>Vacío</p> : null}
            </section>
          )
        })}
      </div>
    </>
  )
}
