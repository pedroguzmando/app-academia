'use client'
import { useActionState } from 'react'
import { nuevaClave, type EstadoAuth } from './actions'

/** Contraseña nueva: llega aquí desde el correo de recuperación (ya con sesión en la app). */
export function NuevaClaveForm() {
  const [st, accion, pend] = useActionState<EstadoAuth, FormData>(nuevaClave, {})
  return (
    <form action={accion}>
      <div className="fld"><label htmlFor="password">Contraseña nueva</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required /><small>Mínimo 8 caracteres.</small></div>
      <div className="fld"><label htmlFor="repetir">Repítela</label><input id="repetir" name="repetir" type="password" autoComplete="new-password" minLength={8} required /></div>
      {st.error ? <p className="alert bad" role="alert">{st.error}</p> : null}
      <button className="btn btn-green btn-block" style={{ marginTop: 18 }} disabled={pend}>{pend ? 'Guardando…' : 'Guardar y entrar'}</button>
    </form>
  )
}
