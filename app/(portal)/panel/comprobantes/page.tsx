import { exigir, puedeVer } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { fecha, hora, monto } from '@/lib/formato'
import { revisarPago } from '../actions'

export const metadata = { title: 'Comprobantes' }

type Pago = {
  id: string; monto: number; moneda: string; metodo: string; comprobante_path: string | null; estado: string; nota: string | null; created_at: string
  perfiles: { nombre: string; email: string | null } | null
  inscripciones: { programas: { nombre: string } | null } | null
}

export default async function Comprobantes({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const yo = await exigir(['contabilidad', 'ventas', 'soporte'])
  const { ver = 'pendiente' } = await searchParams
  const estado = ['pendiente', 'aprobado', 'rechazado'].includes(ver) ? ver : 'pendiente'
  const db = await supabaseServer()
  const { data } = await db.from('pagos')
    .select('id,monto,moneda,metodo,comprobante_path,estado,nota,created_at,perfiles!pagos_estudiante_id_fkey(nombre,email),inscripciones(programas(nombre))')
    .eq('estado', estado).order('created_at', { ascending: estado === 'pendiente' }).limit(100)
  const pagos = (data ?? []) as unknown as Pago[]
  // Enlaces firmados (10 min) para ver los comprobantes privados.
  const paths = pagos.map((p) => p.comprobante_path).filter(Boolean) as string[]
  const firmados: Record<string, string> = {}
  if (paths.length) {
    const { data: urls } = await db.storage.from('comprobantes').createSignedUrls(paths, 600)
    ;(urls ?? []).forEach((u) => { if (u.path && u.signedUrl) firmados[u.path] = u.signedUrl })
  }
  const puedeValidar = puedeVer(yo.rol, ['contabilidad', 'soporte'])

  return (
    <>
      <div className="ph"><div><h1>Comprobantes</h1><span className="s">Transferencias y depósitos que suben los estudiantes. Al aprobar, la inscripción se activa sola.</span></div></div>
      <nav className="tabs">
        {[['pendiente', 'Por validar'], ['aprobado', 'Aprobados'], ['rechazado', 'Rechazados']].map(([v, l]) => (
          <a key={v} href={`/panel/comprobantes?ver=${v}`} className={estado === v ? 'on' : ''}>{l}</a>
        ))}
      </nav>
      <div className="stack">
        {pagos.map((p) => (
          <div className="box row wrap between" key={p.id}>
            <div style={{ minWidth: 220 }}>
              <b style={{ color: 'var(--ink)', fontSize: 17 }}>{p.perfiles?.nombre ?? 'Estudiante'}</b>
              <div className="muted" style={{ fontSize: 13.5 }}>{p.inscripciones?.programas?.nombre ?? 'Sin programa'} · {p.metodo} · {fecha(p.created_at)} {hora(p.created_at)}</div>
              {p.nota ? <div style={{ fontSize: 13.5, marginTop: 4 }}>Nota: {p.nota}</div> : null}
            </div>
            <b style={{ font: '800 22px var(--head)', color: 'var(--ink)' }}>{monto(p.monto, p.moneda)}</b>
            <div className="row wrap">
              {p.comprobante_path && firmados[p.comprobante_path] ? <a className="btn btn-out btn-sm" href={firmados[p.comprobante_path]} target="_blank" rel="noopener">Ver comprobante</a> : <span className="tag t-warn">Sin archivo</span>}
              {puedeValidar && estado === 'pendiente' ? (
                <form action={revisarPago} className="row wrap">
                  <input type="hidden" name="id" value={p.id} />
                  <input name="nota" className="inp" placeholder="Nota (opcional)" style={{ width: 180, minHeight: 36 }} aria-label="Nota" />
                  <button className="btn btn-green btn-sm" name="estado" value="aprobado">Aprobar</button>
                  <button className="btn btn-bad btn-sm" name="estado" value="rechazado">Rechazar</button>
                </form>
              ) : <span className={'tag ' + (p.estado === 'aprobado' ? 't-ok' : p.estado === 'rechazado' ? 't-bad' : 't-warn')}>{p.estado}</span>}
            </div>
          </div>
        ))}
        {!pagos.length ? <p className="box empty">No hay comprobantes en esta lista.</p> : null}
      </div>
    </>
  )
}
