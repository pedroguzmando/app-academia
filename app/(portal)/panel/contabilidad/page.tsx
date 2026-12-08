import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { fecha, monto, hoyRD } from '@/lib/formato'
import { tasaDop } from '@/lib/datos'

export const metadata = { title: 'Contabilidad' }

export default async function Contabilidad({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await exigir(['contabilidad'])
  const sp = await searchParams
  const mes = /^\d{4}-\d{2}$/.test(sp.mes ?? '') ? sp.mes! : hoyRD().slice(0, 7)
  const [y, m] = mes.split('-').map(Number) as [number, number]
  const sig = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
  const db = await supabaseServer()
  const [{ data }, tasa] = await Promise.all([
    db.from('pagos').select('id,monto,moneda,metodo,revisado_at,perfiles!pagos_estudiante_id_fkey(nombre),inscripciones(programas(nombre))')
      .eq('estado', 'aprobado').gte('revisado_at', `${mes}-01T00:00:00-04:00`).lt('revisado_at', `${sig}-01T00:00:00-04:00`).order('revisado_at'),
    tasaDop(),
  ])
  type P = { id: string; monto: number; moneda: string; metodo: string; revisado_at: string; perfiles: { nombre: string } | null; inscripciones: { programas: { nombre: string } | null } | null }
  const pagos = (data ?? []) as unknown as P[]
  const usd = (p: P) => (p.moneda === 'DOP' ? Number(p.monto) / tasa : Number(p.monto))
  const total = pagos.reduce((a, p) => a + usd(p), 0)
  const porProg: Record<string, number> = {}
  pagos.forEach((p) => { const k = p.inscripciones?.programas?.nombre ?? 'Otros'; porProg[k] = (porProg[k] ?? 0) + usd(p) })
  const max = Math.max(1, ...Object.values(porProg))
  const csv = 'data:text/csv;charset=utf-8,' + encodeURIComponent(['Fecha,Estudiante,Programa,Metodo,Moneda,Monto'].concat(pagos.map((p) => [fecha(p.revisado_at, { year: 'numeric', month: '2-digit', day: '2-digit' }), p.perfiles?.nombre ?? '', p.inscripciones?.programas?.nombre ?? '', p.metodo, p.moneda, p.monto].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))).join('\n'))

  return (
    <>
      <div className="ph"><div><h1>Contabilidad</h1><span className="s">Pagos aprobados. Montos en RD$ convertidos a US$ con la tasa de referencia RD${tasa}.</span></div>
        <form className="row"><input type="month" name="mes" defaultValue={mes} className="inp" style={{ width: 180 }} aria-label="Mes" /><button className="btn btn-navy btn-sm">Ver</button>
          <a className="btn btn-out btn-sm" href={csv} download={`pagos-${mes}.csv`}>Descargar CSV</a></form>
      </div>
      <div className="kpis">
        <div className="kpi"><span>Cobrado en el mes</span><b>{monto(Math.round(total * 100) / 100, 'USD')}</b><small>{pagos.length} pagos</small></div>
        <div className="kpi"><span>Equivalente en pesos</span><b>{monto(Math.round(total * tasa), 'DOP')}</b><small>Tasa RD${tasa}</small></div>
      </div>
      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="box"><div className="bh"><h3>Por programa</h3></div>
          {Object.entries(porProg).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
            <div key={k} style={{ marginTop: 12 }}><div className="row between"><b style={{ color: 'var(--ink)' }}>{k}</b><b style={{ color: 'var(--ink)' }}>{monto(Math.round(v * 100) / 100, 'USD')}</b></div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${(v * 100) / max}%` }} /></div></div>
          ))}
          {!pagos.length ? <p className="empty">Sin pagos aprobados este mes.</p> : null}
        </div>
        <div className="box tbl-wrap"><div className="bh"><h3>Detalle</h3></div>
          <table className="tbl"><thead><tr><th>Fecha</th><th>Estudiante</th><th>Método</th><th>Monto</th></tr></thead>
            <tbody>{pagos.map((p) => <tr key={p.id}><td>{fecha(p.revisado_at)}</td><td><b>{p.perfiles?.nombre}</b><div className="muted" style={{ fontSize: 12.5 }}>{p.inscripciones?.programas?.nombre}</div></td><td>{p.metodo}</td><td><b>{monto(p.monto, p.moneda)}</b></td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </>
  )
}
