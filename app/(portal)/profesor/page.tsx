import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { cap, fecha, hora, iniciales } from '@/lib/formato'

export const metadata = { title: 'Mis cohortes' }

export default async function Profesor() {
  const yo = await exigir(['profesor', 'academica'])
  const db = await supabaseServer()
  const [{ data: cohortes }, { data: sesiones }] = await Promise.all([
    db.from('cohortes').select('id,nombre,inicio,fin,programa_id,programas(nombre),inscripciones(id,estado,estudiante_id,perfiles!inscripciones_estudiante_id_fkey(nombre,email,telefono))').eq('profesor_id', yo.id),
    db.from('sesiones').select('id,titulo,inicio,enlace').eq('profesor_id', yo.id).gte('inicio', new Date(Date.now() - 2 * 3600e3).toISOString()).order('inicio').limit(10),
  ])
  type C = { id: string; nombre: string; inicio: string | null; programas: { nombre: string } | null; inscripciones: { id: string; estado: string; perfiles: { nombre: string; email: string | null; telefono: string | null } | null }[] }
  const lista = (cohortes ?? []) as unknown as C[]
  return (
    <>
      <div className="ph"><div><span className="s">Portal del profesor</span><h1>Hola, {yo.nombre.split(' ')[0]}</h1></div></div>
      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="stack">
          {lista.map((c) => (
            <div className="box" key={c.id}>
              <div className="bh"><h3>{c.programas?.nombre} · {c.nombre}</h3><span className="tag">{c.inscripciones.filter((i) => i.estado !== 'cancelada').length} estudiantes</span></div>
              <div className="list">
                {c.inscripciones.filter((i) => i.estado !== 'cancelada').map((i) => (
                  <div className="li" key={i.id}><span className="av-s">{iniciales(i.perfiles?.nombre ?? '?')}</span><div className="t"><b>{i.perfiles?.nombre}</b><span>{i.perfiles?.email}</span></div><span className={'tag ' + (i.estado === 'activa' ? 't-ok' : 't-warn')}>{i.estado === 'activa' ? 'Activa' : i.estado === 'completada' ? 'Completada' : 'Pago pendiente'}</span></div>
                ))}
              </div>
            </div>
          ))}
          {!lista.length ? <p className="box empty">Todavía no tienes cohortes asignadas. Coordinación académica te asigna desde el panel.</p> : null}
        </div>
        <div className="box">
          <div className="bh"><h3>Mis próximas clases</h3></div>
          <div className="list">
            {(sesiones ?? []).map((s) => (
              <div className="li" key={s.id}><div className="t"><b>{s.titulo}</b><span>{cap(fecha(s.inicio, { weekday: 'long', day: 'numeric', month: 'short' }))} · {hora(s.inicio)}</span></div>
                {s.enlace ? <a className="btn btn-navy btn-sm" href={s.enlace} target="_blank" rel="noopener">Entrar</a> : null}</div>
            ))}
            {!(sesiones ?? []).length ? <p className="empty">No tienes clases agendadas.</p> : null}
          </div>
        </div>
      </div>
    </>
  )
}
