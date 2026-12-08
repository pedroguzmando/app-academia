import { exigir, puedeVer } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { fecha, iniciales, ESTADO_INSC } from '@/lib/formato'
import { AutoSelect } from '@/components/AutoSelect'
import { asignarCohorte, emitirCertificado } from '../actions'

export const metadata = { title: 'Estudiantes' }

type Insc = {
  id: string; estado: string; created_at: string; cohorte_id: string | null; programa_id: string; estudiante_id: string
  perfiles: { nombre: string; email: string | null; telefono: string | null } | null
  programas: { nombre: string } | null
}

export default async function Estudiantes({ searchParams }: { searchParams: Promise<{ q?: string; programa?: string }> }) {
  const yo = await exigir(['ventas', 'contabilidad', 'academica', 'soporte'])
  const sp = await searchParams
  const db = await supabaseServer()
  let q = db.from('inscripciones')
    .select('id,estado,created_at,cohorte_id,programa_id,estudiante_id,perfiles!inscripciones_estudiante_id_fkey(nombre,email,telefono),programas(nombre)')
    .order('created_at', { ascending: false }).limit(300)
  if (sp.programa) q = q.eq('programa_id', sp.programa)
  const [{ data }, { data: progs }, { data: cohortes }, { data: lecciones }, { data: prog }] = await Promise.all([
    q,
    db.from('programas').select('id,nombre').in('tipo', ['mentoria', 'curso']).order('orden'),
    db.from('cohortes').select('id,programa_id,nombre'),
    db.from('lecciones').select('id,modulos(programa_id)'),
    db.from('progreso').select('estudiante_id,leccion_id'),
  ])
  let lista = (data ?? []) as unknown as Insc[]
  if (sp.q) { const t = sp.q.toLowerCase(); lista = lista.filter((i) => (i.perfiles?.nombre ?? '').toLowerCase().includes(t) || (i.perfiles?.email ?? '').toLowerCase().includes(t)) }
  const lecPorProg: Record<string, Set<string>> = {}
  ;((lecciones ?? []) as unknown as { id: string; modulos: { programa_id: string } | null }[]).forEach((l) => {
    const pid = l.modulos?.programa_id; if (!pid) return
    ;(lecPorProg[pid] ||= new Set()).add(l.id)
  })
  const avance = (i: Insc) => {
    const set = lecPorProg[i.programa_id]; if (!set?.size) return null
    const hechas = (prog ?? []).filter((p) => p.estudiante_id === i.estudiante_id && set.has(p.leccion_id)).length
    return Math.round((hechas * 100) / set.size)
  }
  const academica = puedeVer(yo.rol, ['academica'])
  const asigna = puedeVer(yo.rol, ['academica', 'ventas'])

  return (
    <>
      <div className="ph"><div><h1>Estudiantes</h1><span className="s">{lista.length} inscripciones</span></div>
        <form className="row wrap">
          <input name="q" className="inp" placeholder="Buscar por nombre o correo" defaultValue={sp.q ?? ''} style={{ width: 240 }} aria-label="Buscar" />
          <select name="programa" className="inp" defaultValue={sp.programa ?? ''} style={{ width: 210 }} aria-label="Programa">
            <option value="">Todos los programas</option>
            {(progs ?? []).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
          <button className="btn btn-navy btn-sm">Filtrar</button>
        </form>
      </div>
      <div className="box tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Estudiante</th><th>Programa</th><th>Estado</th><th>Cohorte</th><th>Avance</th><th></th></tr></thead>
          <tbody>
            {lista.map((i) => {
              const a = avance(i)
              return (
                <tr key={i.id}>
                  <td><div className="row"><span className="av-s">{iniciales(i.perfiles?.nombre ?? '?')}</span><div><b>{i.perfiles?.nombre ?? 'Sin nombre'}</b><div className="muted" style={{ fontSize: 12.5 }}>{i.perfiles?.email} · desde {fecha(i.created_at)}</div></div></div></td>
                  <td>{i.programas?.nombre}</td>
                  <td><span className={'tag ' + (i.estado === 'activa' ? 't-ok' : i.estado === 'pendiente_pago' ? 't-warn' : i.estado === 'completada' ? 't-navy' : '')}>{ESTADO_INSC[i.estado]}</span></td>
                  <td style={{ minWidth: 150 }}>
                    {asigna ? (
                      <AutoSelect action={asignarCohorte} name="cohorte_id" value={i.cohorte_id ?? ''} hidden={{ id: i.id }} label="Cohorte"
                        options={[['', 'Sin cohorte'], ...((cohortes ?? []).filter((c) => c.programa_id === i.programa_id).map((c) => [c.id, c.nombre] as [string, string]))]} />
                    ) : (cohortes ?? []).find((c) => c.id === i.cohorte_id)?.nombre ?? 'Sin cohorte'}
                  </td>
                  <td style={{ minWidth: 120 }}>{a == null ? <span className="muted">Sin lecciones</span> : <><div className="bar"><i style={{ width: `${a}%` }} /></div><small className="muted">{a}%</small></>}</td>
                  <td>
                    {academica && i.estado === 'activa' ? (
                      <form action={emitirCertificado}>
                        <input type="hidden" name="estudiante_id" value={i.estudiante_id} /><input type="hidden" name="programa_id" value={i.programa_id} />
                        <button className="btn btn-out btn-sm">Emitir certificado</button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!lista.length ? <p className="empty">Todavía no hay estudiantes inscritos.</p> : null}
      </div>
    </>
  )
}
