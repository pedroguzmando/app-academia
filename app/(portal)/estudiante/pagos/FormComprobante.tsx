'use client'
import { startTransition, useActionState, useRef, useState } from 'react'
import { registrarPago, type EstadoPago } from '../actions'
import { supabaseNavegador } from '@/lib/supabase/navegador'

const TIPOS = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/

export function FormComprobante({ uid, opciones }: { uid: string; opciones: { id: string; nombre: string }[] }) {
  const [st, accion, pend] = useActionState<EstadoPago, FormData>(registrarPago, {})
  const [subiendo, setSubiendo] = useState(false)
  const [err, setErr] = useState('')
  const pathRef = useRef<HTMLInputElement>(null)

  // Sube el archivo directo a Storage (sin pasar por el servidor) y luego registra el pago.
  async function enviar(fd: FormData) {
    setErr('')
    const f = fd.get('archivo')
    if (!(f instanceof File) || !f.size) { setErr('Sube la foto o el PDF del comprobante.'); return }
    if (f.size > 10 * 1024 * 1024) { setErr('El archivo pesa más de 10 MB.'); return }
    if (!TIPOS.test(f.type)) { setErr('Sube una imagen (JPG, PNG) o un PDF.'); return }
    setSubiendo(true)
    const ext = f.type === 'application/pdf' ? 'pdf' : (f.type.split('/')[1] || 'jpg')
    const path = `${uid}/${Date.now()}.${ext}`
    const { error } = await supabaseNavegador().storage.from('comprobantes').upload(path, f, { contentType: f.type })
    setSubiendo(false)
    if (error) { setErr('No pudimos subir el archivo. Revisa tu conexión e inténtalo de nuevo.'); return }
    fd.delete('archivo')
    fd.set('comprobante_path', path)
    if (pathRef.current) pathRef.current.value = path
    startTransition(() => accion(fd))
  }

  if (st.ok) return <p className="alert ok" role="status">{st.ok}</p>
  const ocupado = subiendo || pend
  return (
    <form action={enviar}>
      <input type="hidden" name="comprobante_path" ref={pathRef} />
      <div className="fld"><label htmlFor="pi">Programa</label><select id="pi" name="inscripcion_id" required>{opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}</select></div>
      <div className="g2">
        <div className="fld"><label htmlFor="pm">Monto</label><input id="pm" name="monto" type="number" min="1" step="0.01" required /></div>
        <div className="fld"><label htmlFor="pc">Moneda</label><select id="pc" name="moneda"><option value="USD">US$</option><option value="DOP">RD$</option></select></div>
      </div>
      <div className="fld"><label htmlFor="pt">Método</label><select id="pt" name="metodo"><option value="transferencia">Transferencia</option><option value="efectivo">Depósito o efectivo</option><option value="paypal">PayPal</option></select></div>
      <div className="fld"><label htmlFor="pa">Comprobante (foto o PDF, máx. 10 MB)</label><input id="pa" name="archivo" type="file" accept="image/*,application/pdf" required /></div>
      <div className="fld"><label htmlFor="pn">Nota (opcional)</label><input id="pn" name="nota" placeholder="Ej.: primera cuota" /></div>
      {err || st.error ? <p className="alert bad" role="alert">{err || st.error}</p> : null}
      <button className="btn btn-green btn-block" style={{ marginTop: 16 }} disabled={ocupado}>{subiendo ? 'Subiendo archivo…' : pend ? 'Registrando…' : 'Enviar comprobante'}</button>
    </form>
  )
}
