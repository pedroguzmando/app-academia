import Link from 'next/link'
import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { cap, fecha, hora, ESTADO_INSC, WEB_URL } from '@/lib/formato'
import { Icon } from '@/components/Icon'

export const metadata = { title: 'Mis programas' }

export default async function MiInicio() {
  const yo = await exigir()
  const db = await supabaseServer()
  // Todo se filtra por la persona (no solo por permisos), así «Ver como» muestra exactamente lo suyo.
  const [{ data: insc }, { data: certs }, { data: prog }] = await Promise.all([
    db.from('inscripciones').select('id,estado,programa_id,cohorte_id,programas(slug,nombre,imagen,tipo),cohortes(nombre)').eq('estudiante_id', yo.id).order('created_at'),
    db.from('certificados').select('codigo,emitido_at,programas(nombre)').eq('estudiante_id', yo.id),
    db.from('progreso').select('leccion_id,lecciones(modulos(programa_id))').eq('estudiante_id', yo.id),
  ])
  const activas = ((insc ?? []) as { estado: string; programa_id: string; cohorte_id: string | null }[]).filter((i) => i.estado === 'activa' || i.estado === 'completada')
  const cohortes = activas.map((i) => i.cohorte_id).filter(Boolean) as string[]
  const progs = activas.map((i) => i.programa_id)
  const [{ data: clases }, { data: avisos }] = await Promise.all([
    cohortes.length
      ? db.from('sesiones').select('id,titulo,inicio,enlace').in('cohorte_id', cohortes).gte('inicio', new Date(Date.now() - 2 * 3600e3).toISOString()).order('inicio').limit(5)
      : Promise.resolve({ data: [] as { id: string; titulo: string; inicio: string; enlace: string | null }[] }),
    db.from('comunicados').select('id,titulo,cuerpo,created_at').or(progs.length ? `programa_id.is.null,programa_id.in.(${progs.join(',')})` : 'programa_id.is.null').order('created_at', { ascending: false }).limit(3),
  ])
  const { data: totales } = await db.from('lecciones').select('id,modulos(programa_id)')
  type I = { id: string; estado: string; programa_id: string; programas: { slug: string; nombre: string; imagen: string | null; tipo: string } | null; cohortes: { nombre: string } | null }
  const total: Record<string, number> = {}, hechas: Record<string, number> = {}
  ;((totales ?? []) as unknown as { modulos: { programa_id: string } | null }[]).forEach((l) => { const k = l.modulos?.programa_id; if (k) total[k] = (total[k] ?? 0) + 1 })
  ;((prog ?? []) as unknown as { lecciones: { modulos: { programa_id: string } | null } | null }[]).forEach((p) => { const k = p.lecciones?.modulos?.programa_id; if (k) hechas[k] = (hechas[k] ?? 0) + 1 })
  const lista = (insc ?? []) as unknown as I[]

  return (
    <>
      <div className="ph"><div><span className="s">Guzmán Academy</span><h1>Hola, {yo.nombre.split(' ')[0] || 'bienvenido'}</h1></div></div>
      {!lista.length ? (
        <div className="box center" style={{ padding: 36 }}>
          <h3 style={{ font: '700 24px var(--serif)' }}>Todavía no estás en ningún programa</h3>
          <p className="muted" style={{ marginTop: 8 }}>Elige tu mentoría o curso y empieza hoy.</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}><Link className="btn btn-green" href="/estudiante/catalogo">Ver programas</Link><a className="btn btn-out" href={`${WEB_URL}/diagnostico`}>Agendar diagnóstico</a></div>
        </div>
      ) : (
        <div className="grid3">
          {lista.map((i) => {
            const t = total[i.programa_id] ?? 0, h = hechas[i.programa_id] ?? 0, pct = t ? Math.round((h * 100) / t) : 0
            const activa = i.estado === 'activa' || i.estado === 'completada'
            return (
              <div className="box" key={i.id} style={{ padding: 0, overflow: 'hidden' }}>
                {i.programas?.imagen ? <img src={i.programas.imagen} alt="" style={{ height: 140, width: '100%', objectFit: 'cover' }} /> : null}
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className={'tag ' + (activa ? 't-ok' : 't-warn')} style={{ alignSelf: 'flex-start' }}>{ESTADO_INSC[i.estado]}</span>
                  <b style={{ font: '700 20px var(--serif)', color: 'var(--ink)' }}>{i.programas?.nombre}</b>
                  {i.cohortes ? <span className="muted" style={{ fontSize: 13 }}>{i.cohortes.nombre}</span> : null}
                  {activa && t ? <><div className="bar"><i style={{ width: `${pct}%` }} /></div><small className="muted">{h} de {t} lecciones · {pct}%</small></> : null}
                  {activa ? <Link className="btn btn-green btn-sm" href={`/estudiante/programa/${i.programas?.slug}`}>Continuar</Link>
                    : i.estado === 'pendiente_pago' ? <Link className="btn btn-navy btn-sm" href="/estudiante/pagos">Subir comprobante</Link> : null}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <div className="grid2" style={{ marginTop: 16 }}>
        <div className="box">
          <div className="bh"><h3>Próximas clases</h3></div>
          <div className="list">
            {(clases ?? []).map((c) => (
              <div className="li" key={c.id}><Icon n="video" /><div className="t"><b>{c.titulo}</b><span>{cap(fecha(c.inicio, { weekday: 'long', day: 'numeric', month: 'short' }))} · {hora(c.inicio)}</span></div>
                {c.enlace ? <a className="btn btn-navy btn-sm" href={c.enlace} target="_blank" rel="noopener">Entrar</a> : null}</div>
            ))}
            {!(clases ?? []).length ? <p className="empty">No tienes clases programadas.</p> : null}
          </div>
        </div>
        <div className="box">
          <div className="bh"><h3>Comunicados</h3></div>
          <div className="list">
            {(avisos ?? []).map((a) => <div className="li" key={a.id}><div className="t"><b>{a.titulo}</b><span style={{ whiteSpace: 'normal' }}>{a.cuerpo.slice(0, 160)}{a.cuerpo.length > 160 ? '…' : ''}</span></div></div>)}
            {!(avisos ?? []).length ? <p className="empty">Sin comunicados por ahora.</p> : null}
          </div>
        </div>
        {(certs ?? []).length ? (
          <div className="box">
            <div className="bh"><h3>Certificados</h3></div>
            {((certs ?? []) as unknown as { codigo: string; emitido_at: string; programas: { nombre: string } | null }[]).map((c) => (
              <div className="li" key={c.codigo}><Icon n="trophy" /><div className="t"><b>{c.programas?.nombre}</b><span>Código {c.codigo} · {fecha(c.emitido_at)}</span></div>
                <a className="btn btn-out btn-sm" href={`${WEB_URL}/certificado?codigo=${c.codigo}`} target="_blank" rel="noopener">Verificar</a></div>
            ))}
          </div>
        ) : null}
      </div>
    </>
  )
}
