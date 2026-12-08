import Link from 'next/link'
import { exigir, puedeVer } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { cap, fecha, hora, hoyRD, monto, ESTADO_LEAD } from '@/lib/formato'
import { tasaDop } from '@/lib/datos'

export const metadata = { title: 'Resumen del día' }

export default async function Resumen() {
  const yo = await exigir(['ventas', 'contabilidad', 'academica', 'soporte'])
  const db = await supabaseServer()
  const hoy = hoyRD()
  const iniDia = `${hoy}T00:00:00-04:00`, finDia = `${hoy}T23:59:59-04:00`
  const iniMes = `${hoy.slice(0, 8)}01T00:00:00-04:00`
  const verPagos = puedeVer(yo.rol, ['contabilidad', 'ventas', 'soporte'])
  const verLeads = puedeVer(yo.rol, ['ventas', 'soporte'])

  const [pagosMes, porValidar, inscHoy, clases, leads, tasa] = await Promise.all([
    verPagos ? db.from('pagos').select('monto,moneda').eq('estado', 'aprobado').gte('revisado_at', iniMes) : Promise.resolve({ data: [] }),
    verPagos ? db.from('pagos').select('id,monto,moneda,created_at,perfiles!pagos_estudiante_id_fkey(nombre)').eq('estado', 'pendiente').order('created_at').limit(5) : Promise.resolve({ data: [] }),
    db.from('inscripciones').select('id', { count: 'exact', head: true }).gte('created_at', iniDia),
    db.from('sesiones').select('id,titulo,tipo,inicio,enlace').gte('inicio', iniDia).lte('inicio', finDia).order('inicio'),
    verLeads ? db.from('leads').select('id,nombre,programa_slug,origen,estado,created_at').eq('estado', 'nuevo').order('created_at', { ascending: false }).limit(6) : Promise.resolve({ data: [] }),
    tasaDop(),
  ])
  const ingresos = (pagosMes.data ?? []).reduce((a: number, p: { monto: number; moneda: string }) => a + (p.moneda === 'DOP' ? Number(p.monto) / tasa : Number(p.monto)), 0)
  const saludo = (() => { const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santo_Domingo', hour: 'numeric', hour12: false }).format(new Date())); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches' })()
  type PagoP = { id: string; monto: number; moneda: string; created_at: string; perfiles: { nombre: string } | null }
  type LeadP = { id: string; nombre: string; programa_slug: string | null; origen: string; estado: string; created_at: string }

  return (
    <>
      <div className="ph">
        <div>
          <span className="s">{cap(fecha(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }))}</span>
          <h1>{saludo}, {yo.nombre.split(' ')[0] || 'equipo'}</h1>
        </div>
      </div>
      <div className="kpis">
        {verPagos ? <div className="kpi"><span>Ingresos del mes</span><b>{monto(Math.round(ingresos * 100) / 100, 'USD')}</b><small>Pagos aprobados</small></div> : null}
        <div className="kpi"><span>Inscripciones de hoy</span><b>{inscHoy.count ?? 0}</b><small>Nuevas</small></div>
        {verPagos ? <div className="kpi"><span>Pagos por validar</span><b>{(porValidar.data ?? []).length}</b><small>Con comprobante</small></div> : null}
        <div className="kpi"><span>Agenda de hoy</span><b>{(clases.data ?? []).length}</b><small>Clases y citas</small></div>
        {verLeads ? <div className="kpi"><span>Leads nuevos</span><b>{(leads.data ?? []).length}</b><small>Sin contactar</small></div> : null}
      </div>
      <div className="grid2">
        {verPagos ? (
          <div className="box">
            <div className="bh"><h3>Pagos por validar</h3><Link className="btn btn-out btn-sm" href="/panel/comprobantes">Abrir bandeja</Link></div>
            <div className="list">
              {((porValidar.data ?? []) as unknown as PagoP[]).map((p) => (
                <div className="li" key={p.id}><div className="t"><b>{p.perfiles?.nombre ?? 'Estudiante'}</b><span>{fecha(p.created_at)} · {hora(p.created_at)}</span></div><b>{monto(p.monto, p.moneda)}</b></div>
              ))}
              {!(porValidar.data ?? []).length ? <p className="empty">Sin comprobantes pendientes.</p> : null}
            </div>
          </div>
        ) : null}
        <div className="box">
          <div className="bh"><h3>Agenda de hoy</h3><Link className="btn btn-out btn-sm" href="/panel/agenda">Agenda</Link></div>
          <div className="list">
            {(clases.data ?? []).map((c) => (
              <div className="li" key={c.id}>
                <div className="t"><b>{c.titulo}</b><span>{hora(c.inicio)} · {c.tipo}</span></div>
                {c.enlace ? <a className="btn btn-navy btn-sm" href={c.enlace} target="_blank" rel="noopener">Entrar</a> : null}
              </div>
            ))}
            {!(clases.data ?? []).length ? <p className="empty">Nada en la agenda de hoy.</p> : null}
          </div>
        </div>
        {verLeads ? (
          <div className="box">
            <div className="bh"><h3>Leads nuevos</h3><Link className="btn btn-out btn-sm" href="/panel/leads">Tablero</Link></div>
            <div className="list">
              {((leads.data ?? []) as LeadP[]).map((l) => (
                <div className="li" key={l.id}>
                  <div className="t"><b>{l.nombre}</b><span>{l.programa_slug ?? 'Sin programa'} · {l.origen} · {fecha(l.created_at)}</span></div>
                  <span className="tag">{ESTADO_LEAD[l.estado]}</span>
                </div>
              ))}
              {!(leads.data ?? []).length ? <p className="empty">No hay leads nuevos.</p> : null}
            </div>
          </div>
        ) : null}
      </div>
    </>
  )
}
