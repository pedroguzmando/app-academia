'use client'
import { useActionState, useState } from 'react'
import Link from 'next/link'
import { entrar, enlaceMagico, registrarse, recuperarClave, nuevaClave, type EstadoAuth } from './actions'

export function LoginForm({ next }: { next: string }) {
  const [modo, setModo] = useState<'clave' | 'enlace'>('clave')
  const [s1, a1, p1] = useActionState<EstadoAuth, FormData>(entrar, {})
  const [s2, a2, p2] = useActionState<EstadoAuth, FormData>(enlaceMagico, {})
  const st = modo === 'clave' ? s1 : s2
  return (
    <>
      <div className="tabs" role="tablist">
        <a href="#" role="tab" className={modo === 'clave' ? 'on' : ''} onClick={(e) => { e.preventDefault(); setModo('clave') }}>Con contraseña</a>
        <a href="#" role="tab" className={modo === 'enlace' ? 'on' : ''} onClick={(e) => { e.preventDefault(); setModo('enlace') }}>Enlace por correo</a>
      </div>
      <form action={modo === 'clave' ? a1 : a2}>
        <input type="hidden" name="next" value={next} />
        <div className="fld"><label htmlFor="email">Correo electrónico</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
        {modo === 'clave' ? (
          <div className="fld"><label htmlFor="password">Contraseña</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
        ) : (
          <p className="muted" style={{ fontSize: 14, marginTop: 12 }}>Te enviamos un enlace a tu correo y entras sin contraseña.</p>
        )}
        {st.error ? <p className="alert bad" role="alert">{st.error}</p> : null}
        {st.ok ? <p className="alert ok" role="status">{st.ok}</p> : null}
        <button className="btn btn-green btn-block" style={{ marginTop: 18 }} disabled={p1 || p2}>
          {modo === 'clave' ? (p1 ? 'Entrando…' : 'Entrar') : (p2 ? 'Enviando…' : 'Enviarme el enlace')}
        </button>
      </form>
      {modo === 'clave' ? <p style={{ marginTop: 14, fontSize: 14 }}><Link className="lnk" href="/recuperar">¿Olvidaste tu contraseña?</Link></p> : null}
      <p style={{ marginTop: 18, fontSize: 14 }}>¿Primera vez? <Link className="lnk" href="/registro">Crea tu cuenta de estudiante</Link></p>
    </>
  )
}

export function RegistroForm() {
  const [st, accion, pend] = useActionState<EstadoAuth, FormData>(registrarse, {})
  if (st.ok) return <p className="alert ok" role="status">{st.ok}</p>
  return (
    <form action={accion}>
      <div className="fld"><label htmlFor="nombre">Nombre completo</label><input id="nombre" name="nombre" autoComplete="name" required /></div>
      <div className="fld"><label htmlFor="telefono">WhatsApp</label><input id="telefono" name="telefono" type="tel" autoComplete="tel" /></div>
      <div className="fld"><label htmlFor="email">Correo electrónico</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
      <div className="fld"><label htmlFor="password">Contraseña</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required /><small>Mínimo 8 caracteres.</small></div>
      {st.error ? <p className="alert bad" role="alert">{st.error}</p> : null}
      <button className="btn btn-green btn-block" style={{ marginTop: 18 }} disabled={pend}>{pend ? 'Creando…' : 'Crear mi cuenta'}</button>
      <p style={{ marginTop: 18, fontSize: 14 }}>¿Ya tienes cuenta? <Link className="lnk" href="/login">Entra aquí</Link></p>
    </form>
  )
}

export function RecuperarForm() {
  const [st, accion, pend] = useActionState<EstadoAuth, FormData>(recuperarClave, {})
  if (st.ok) return <><p className="alert ok" role="status">{st.ok}</p><p style={{ marginTop: 18, fontSize: 14 }}><Link className="lnk" href="/login">Volver a entrar</Link></p></>
  return (
    <form action={accion}>
      <div className="fld"><label htmlFor="email">Correo electrónico</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
      {st.error ? <p className="alert bad" role="alert">{st.error}</p> : null}
      <button className="btn btn-green btn-block" style={{ marginTop: 18 }} disabled={pend}>{pend ? 'Enviando…' : 'Enviarme el enlace'}</button>
      <p style={{ marginTop: 18, fontSize: 14 }}><Link className="lnk" href="/login">Volver a entrar</Link></p>
    </form>
  )
}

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
