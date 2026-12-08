import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { dinero, fecha, monto } from '@/lib/formato'
import { tasaDop } from '@/lib/datos'
import { FormComprobante } from './FormComprobante'

export const metadata = { title: 'Pagos y comprobantes' }

export default async function Pagos({ searchParams }: { searchParams: Promise<{ nuevo?: string }> }) {
  const yo = await exigir()
  const sp = await searchParams
  const db = await supabaseServer()
  const [{ data: insc }, { data: pagos }, tasa] = await Promise.all([
    db.from('inscripciones').select('id,estado,programas(nombre,precio_usd)').eq('estudiante_id', yo.id).in('estado', ['pendiente_pago', 'activa']),
    db.from('pagos').select('id,monto,moneda,metodo,estado,nota,created_at,inscripciones(programas(nombre))').eq('estudiante_id', yo.id).order('created_at', { ascending: false }),
    tasaDop(),
  ])
  type I = { id: string; estado: string; programas: { nombre: string; precio_usd: number | null } | null }
  const lista = (insc ?? []) as unknown as I[]
  const pendientes = lista.filter((i) => i.estado === 'pendiente_pago')
  type P = { id: string; monto: number; moneda: string; metodo: string; estado: string; nota: string | null; created_at: string; inscripciones: { programas: { nombre: string } | null } | null }

  return (
    <>
      <div className="ph"><div><h1>Pagos y comprobantes</h1><span className="s">Sube la foto de tu transferencia o depósito.</span></div></div>
      {sp.nuevo ? <p className="alert ok" style={{ marginTop: 0, marginBottom: 16 }}>¡Te inscribiste! Ahora sube tu comprobante de pago para activar el programa.</p> : null}
      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="box">
          <div className="bh"><h3>Subir comprobante</h3></div>
          {pendientes.length || lista.length ? (
            <>
              {pendientes.map((i) => <p key={i.id} className="alert warn" style={{ marginTop: 0, marginBottom: 8 }}>{i.programas?.nombre}: {dinero(i.programas?.precio_usd)} ({dinero(i.programas?.precio_usd, 'RD$', tasa)})</p>)}
              <FormComprobante uid={yo.id} opciones={lista.map((i) => ({ id: i.id, nombre: i.programas?.nombre ?? 'Programa' }))} />
              <div className="muted" style={{ fontSize: 13, marginTop: 14 }}>
                <b style={{ color: 'var(--ink)' }}>Datos para transferir:</b> el equipo de Pedro te los envía por WhatsApp al inscribirte. Se mostrarán aquí cuando estén configurados.
              </div>
            </>
          ) : <p className="empty">No tienes pagos pendientes.</p>}
        </div>
        <div className="box">
          <div className="bh"><h3>Historial</h3></div>
          <div className="list">
            {((pagos ?? []) as unknown as P[]).map((p) => (
              <div className="li" key={p.id}>
                <div className="t"><b>{p.inscripciones?.programas?.nombre ?? 'Pago'}</b><span>{fecha(p.created_at)} · {p.metodo}{p.nota && p.estado === 'rechazado' ? ` · ${p.nota}` : ''}</span></div>
                <b style={{ color: 'var(--ink)' }}>{monto(p.monto, p.moneda)}</b>
                <span className={'tag ' + (p.estado === 'aprobado' ? 't-ok' : p.estado === 'rechazado' ? 't-bad' : 't-warn')}>{p.estado === 'pendiente' ? 'En revisión' : p.estado}</span>
              </div>
            ))}
            {!(pagos ?? []).length ? <p className="empty">Todavía no has subido pagos.</p> : null}
          </div>
        </div>
      </div>
    </>
  )
}
