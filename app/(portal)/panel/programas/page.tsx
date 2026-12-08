import { exigir, puedeVer } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { dinero, fecha, TIPO_PROG } from '@/lib/formato'
import { crearCohorte, guardarPrograma } from '../actions'

export const metadata = { title: 'Programas y cohortes' }

export default async function Programas() {
  const yo = await exigir(['academica', 'ventas'])
  const edita = puedeVer(yo.rol, ['academica'])
  const db = await supabaseServer()
  const [{ data: progs }, { data: cohortes }, { data: insc }, { data: profes }] = await Promise.all([
    db.from('programas').select('*').order('orden'),
    db.from('cohortes').select('id,programa_id,nombre,inicio,fin,cupo,abierta,perfiles(nombre)').order('created_at'),
    db.from('inscripciones').select('programa_id,cohorte_id,estado'),
    db.from('perfiles').select('id,nombre').in('rol', ['profesor', 'direccion', 'academica']).order('nombre'),
  ])
  const cuenta = (pid: string, cid?: string) => (insc ?? []).filter((i) => i.programa_id === pid && (!cid || i.cohorte_id === cid) && i.estado !== 'cancelada').length
  type Coh = { id: string; programa_id: string; nombre: string; inicio: string | null; fin: string | null; cupo: number | null; perfiles: { nombre: string } | null }

  return (
    <>
      <div className="ph"><div><span className="s">Oferta académica</span><h1>Programas y cohortes</h1></div>
        <span className="tag t-warn">Precios con «ejemplo» por confirmar</span></div>
      <div className="stack">
        {(progs ?? []).map((p) => (
          <div className="box" key={p.id}>
            <div className="row wrap between">
              <div className="row" style={{ gap: 14 }}>
                {p.imagen ? <img src={p.imagen} alt="" style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }} /> : null}
                <div>
                  <b style={{ color: 'var(--ink)', fontSize: 18 }}>{p.nombre}</b>
                  <div className="muted" style={{ fontSize: 13.5 }}>{TIPO_PROG[p.tipo]} · {dinero(p.precio_usd)}{p.precio_ejemplo ? ' (ejemplo)' : ''} · {cuenta(p.id)} inscritos{!p.publicado ? ' · oculto en el sitio' : ''}</div>
                </div>
              </div>
              {edita ? (
                <form action={guardarPrograma} className="row wrap" style={{ gap: 12 }}>
                  <input type="hidden" name="id" value={p.id} />
                  <label className="row" style={{ gap: 6, fontSize: 13.5, fontWeight: 700 }}>US$<input name="precio" type="number" min="0" step="0.01" defaultValue={p.precio_usd ?? ''} placeholder="Cotización" className="inp" style={{ width: 120, minHeight: 38 }} /></label>
                  <label className="check"><input type="checkbox" name="precio_ejemplo" defaultChecked={p.precio_ejemplo} />Ejemplo</label>
                  <label className="check"><input type="checkbox" name="acepta_tarjeta" defaultChecked={p.acepta_tarjeta} />Tarjeta</label>
                  <label className="check"><input type="checkbox" name="publicado" defaultChecked={p.publicado} />En el sitio</label>
                  <button className="btn btn-navy btn-sm">Guardar</button>
                </form>
              ) : null}
            </div>
            {(p.tipo === 'mentoria' || p.tipo === 'curso') ? (
              <div style={{ marginTop: 14, borderTop: '1px solid var(--grey-2)', paddingTop: 12 }}>
                <b style={{ color: 'var(--ink)', fontSize: 14 }}>Cohortes</b>
                <div className="list">
                  {((cohortes ?? []) as unknown as Coh[]).filter((c) => c.programa_id === p.id).map((c) => (
                    <div className="li" key={c.id}>
                      <div className="t"><b>{c.nombre}</b><span>{c.inicio ? `${fecha(c.inicio + 'T12:00:00')} al ${c.fin ? fecha(c.fin + 'T12:00:00') : '...'}` : 'Sin fechas'} · {c.perfiles?.nombre ?? 'Sin profesor'}</span></div>
                      <span className="tag">{cuenta(p.id, c.id)}{c.cupo ? ` / ${c.cupo}` : ''} estudiantes</span>
                    </div>
                  ))}
                </div>
                {edita ? (
                  <details style={{ marginTop: 8 }}>
                    <summary className="lnk" style={{ cursor: 'pointer' }}>+ Nueva cohorte</summary>
                    <form action={crearCohorte} className="g2">
                      <input type="hidden" name="programa_id" value={p.id} />
                      <div className="fld"><label>Nombre</label><input name="nombre" placeholder="Cohorte B" required /></div>
                      <div className="fld"><label>Profesor</label><select name="profesor_id"><option value="">Sin asignar</option>{(profes ?? []).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></div>
                      <div className="fld"><label>Inicio</label><input name="inicio" type="date" /></div>
                      <div className="fld"><label>Fin</label><input name="fin" type="date" /></div>
                      <div className="fld"><label>Cupo</label><input name="cupo" type="number" min="1" /></div>
                      <div className="fld" style={{ justifyContent: 'flex-end' }}><button className="btn btn-green btn-sm">Crear cohorte</button></div>
                    </form>
                  </details>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </>
  )
}
