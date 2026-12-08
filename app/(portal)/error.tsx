'use client'
import Link from 'next/link'

export default function ErrorPortal({ error, reset: reintentar }: { error: Error & { digest?: string }; reset: () => void }) {
  // En producción el mensaje del servidor llega oculto; la cookie pg_vista avisa que estamos en «Ver como».
  const verComo = error.message?.includes('VER_COMO_SOLO_LECTURA') || (typeof document !== 'undefined' && /(^|; )pg_vista=1/.test(document.cookie))
  return (
    <div className="box center" style={{ padding: 36, maxWidth: 560, margin: '40px auto' }}>
      <h2 style={{ font: '700 26px var(--serif)' }}>{verComo ? 'Estás en «Ver como»' : 'Algo no salió bien'}</h2>
      <p className="muted" style={{ marginTop: 10 }}>
        {verComo
          ? 'Esta vista es solo para mirar. Vuelve a tu vista para hacer cambios.'
          : 'No pudimos completar esa acción. Inténtalo de nuevo; si sigue pasando, avísale a Millstone.'}
      </p>
      <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
        {verComo ? <Link className="btn btn-navy" href="/ver-como">Ir a Ver como</Link> : <button className="btn btn-navy" onClick={reintentar}>Reintentar</button>}
      </div>
    </div>
  )
}
