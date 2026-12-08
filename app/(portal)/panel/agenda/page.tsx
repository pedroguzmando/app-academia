import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { cap, fecha, hora, hoyRD } from '@/lib/formato'
import { borrarSesion, crearSesion } from '../actions'

export const metadata = { title: 'Agenda' }

const TIPO: Record<string, string> = { clase: 'Clase', diagnostico: 'Diagnóstico', mentoria: 'Mentoría', evento: 'Evento' }

export default async function Agenda() {
  await exigir(['academica', 'ventas', 'soporte'])
  const db = await supabaseServer()
  const desde = `${hoyRD()}T00:00:00-04:00`
  const [{ data: sesiones }, { data: cohortes }, { data: profes }] = await Promise.all([
    db.from('sesiones').select('id,titulo,tipo,inicio,enlace,cohortes(nombre,programas(nombre)),perfiles(nombre)').gte('inicio', desde).order('inicio').limit(120),
    db.from('cohortes').select('id,nombre,programas(nombre)').eq('abierta', true),
    db.from('perfiles').select('id,nombre').in('rol', ['profesor', 'direccion', 'academica', 'ventas']).order('nombre'),
  ])
  type S = { id: string; titulo: string; tipo: string; inicio: string; enlace: string | null; cohortes: { nombre: string; programas: { nombre: string } | null } | null; perfiles: { nombre: string } | null }
  const porDia: Record<string, S[]> = {}
  ;((sesiones ?? []) as unknown as S[]).forEach((s) => { const k = cap(fecha(s.inicio, { weekday: 'long', day: 'numeric', month: 'long' })); (porDia[k] ||= []).push(s) })

  return (
    <>
      <div className="ph"><div><h1>Agenda</h1><span className="s">Clases en vivo, diagnósticos y mentorías. Hora de Santo Domingo.</span></div></div>
      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="stack">
          {Object.entries(porDia).map(([dia, lista]) => (
            <div className="box" key={dia}>
              <div className="bh"><h3>{dia}</h3></div>
              <div className="list">
                {lista.map((s) => (
                  <div className="li" key={s.id}>
                    <b style={{ width: 72, color: 'var(--ink)' }}>{hora(s.inicio)}</b>
                    <div className="t"><b>{s.titulo}</b><span>{TIPO[s.tipo]}{s.cohortes ? ` · ${s.cohortes.programas?.nombre} ${s.cohortes.nombre}` : ''}{s.perfiles ? ` · ${s.perfiles.nombre}` : ''}</span></div>
                    {s.enlace ? <a className="btn btn-navy btn-sm" href={s.enlace} target="_blank" rel="noopener">Entrar</a> : null}
                    <form action={borrarSesion}><input type="hidden" name="id" value={s.id} /><button className="btn btn-bad btn-sm" aria-label={`Borrar ${s.titulo}`}>✕</button></form>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {!Object.keys(porDia).length ? <p className="box empty">No hay nada agendado desde hoy.</p> : null}
        </div>
        <form action={crearSesion} className="box">
          <div className="bh"><h3>Agendar</h3></div>
          <div className="fld"><label htmlFor="st">Título</label><input id="st" name="titulo" placeholder="Impulso Digital · Sesión 4" required /></div>
          <div className="g2">
            <div className="fld"><label htmlFor="sy">Tipo</label><select id="sy" name="tipo">{Object.entries(TIPO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
            <div className="fld"><label htmlFor="si">Fecha y hora</label><input id="si" name="inicio" type="datetime-local" required /></div>
          </div>
          <div className="fld"><label htmlFor="sc">Cohorte (para clases)</label><select id="sc" name="cohorte_id"><option value="">Ninguna</option>{((cohortes ?? []) as unknown as { id: string; nombre: string; programas: { nombre: string } | null }[]).map((c) => <option key={c.id} value={c.id}>{c.programas?.nombre} · {c.nombre}</option>)}</select></div>
          <div className="fld"><label htmlFor="sp">Profesor o responsable</label><select id="sp" name="profesor_id"><option value="">Sin asignar</option>{(profes ?? []).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></div>
          <div className="fld"><label htmlFor="se">Enlace de Zoom o Meet</label><input id="se" name="enlace" type="url" placeholder="https://" /></div>
          <button className="btn btn-green btn-block" style={{ marginTop: 16 }}>Guardar en la agenda</button>
          <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>Los estudiantes de la cohorte ven la clase en su app.</p>
        </form>
      </div>
    </>
  )
}
