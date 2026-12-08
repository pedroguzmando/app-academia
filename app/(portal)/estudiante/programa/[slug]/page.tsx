import Link from 'next/link'
import { notFound } from 'next/navigation'
import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { Icon } from '@/components/Icon'
import { marcarLeccion } from '../../actions'

export default async function Programa({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const yo = await exigir()
  const db = await supabaseServer()
  const { data: prog } = await db.from('programas').select('id,nombre,etiqueta,imagen').eq('slug', slug).maybeSingle()
  if (!prog) notFound()
  const { data: insc } = await db.from('inscripciones').select('estado').eq('estudiante_id', yo.id).eq('programa_id', prog.id).maybeSingle()
  const activa = insc && (insc.estado === 'activa' || insc.estado === 'completada')
  const [{ data: modulos }, { data: hechas }] = await Promise.all([
    db.from('modulos').select('id,titulo,orden,lecciones(id,titulo,duracion,video_url,recurso_url,orden)').eq('programa_id', prog.id).order('orden'),
    db.from('progreso').select('leccion_id').eq('estudiante_id', yo.id),
  ])
  const ok = new Set((hechas ?? []).map((h) => h.leccion_id))
  type L = { id: string; titulo: string; duracion: string | null; video_url: string | null; recurso_url: string | null; orden: number }
  const mods = ((modulos ?? []) as unknown as { id: string; titulo: string; lecciones: L[] | null }[]).map((m) => ({ ...m, lecciones: m.lecciones ?? [] }))
  const total = mods.reduce((a, m) => a + m.lecciones.length, 0)
  const pct = total ? Math.round((mods.reduce((a, m) => a + m.lecciones.filter((l) => ok.has(l.id)).length, 0) * 100) / total) : 0

  return (
    <>
      <div className="ph">
        <div><Link className="lnk" href="/estudiante">← Mis programas</Link><h1>{prog.nombre}</h1><span className="s">{prog.etiqueta}</span></div>
        {activa ? <div style={{ minWidth: 220 }}><div className="bar"><i style={{ width: `${pct}%` }} /></div><small className="muted">{pct}% completado</small></div> : null}
      </div>
      {!activa ? (
        <div className="box center" style={{ padding: 32 }}>
          <h3 style={{ font: '700 22px var(--serif)' }}>El contenido se abre cuando validemos tu pago</h3>
          <Link className="btn btn-green" href="/estudiante/pagos" style={{ marginTop: 14 }}>Ir a pagos</Link>
        </div>
      ) : (
        <div className="stack">
          {mods.map((m) => (
            <div className="box" key={m.id}>
              <div className="bh"><h3>{m.titulo}</h3></div>
              {m.lecciones.sort((a, b) => a.orden - b.orden).map((l) => {
                const h = ok.has(l.id)
                return (
                  <div className="lesson" key={l.id}>
                    <form action={marcarLeccion}>
                      <input type="hidden" name="leccion_id" value={l.id} /><input type="hidden" name="hecha" value={h ? '1' : '0'} />
                      <button className={'ck' + (h ? ' on' : '')} aria-label={h ? `Marcar «${l.titulo}» como pendiente` : `Marcar «${l.titulo}» como vista`}>{h ? <Icon n="check" s={16} /> : null}</button>
                    </form>
                    <div style={{ flex: 1, minWidth: 0 }}><b style={{ color: 'var(--ink)' }}>{l.titulo}</b><div className="muted" style={{ fontSize: 13 }}>{l.duracion}</div></div>
                    {l.video_url ? <a className="btn btn-navy btn-sm" href={l.video_url} target="_blank" rel="noopener"><Icon n="play" s={16} />Ver</a> : <span className="tag">Video pronto</span>}
                    {l.recurso_url ? <a className="btn btn-out btn-sm" href={l.recurso_url} target="_blank" rel="noopener"><Icon n="file" s={16} />Material</a> : null}
                  </div>
                )
              })}
            </div>
          ))}
          {!mods.length ? <p className="box empty">El contenido de este programa se publica pronto.</p> : null}
        </div>
      )}
    </>
  )
}
