import { redirect } from 'next/navigation'
import { miPerfilReal, ROLES, type Rol } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { iniciales } from '@/lib/formato'
import { Icon } from '@/components/Icon'
import { salirVista, verComo } from './actions'

export const metadata = { title: 'Ver como' }

const EQUIPO: { rol: Rol; d: string; i: string }[] = [
  { rol: 'ventas', d: 'Leads, comprobantes, estudiantes, agenda y marketing.', i: 'kanban' },
  { rol: 'contabilidad', d: 'Pagos, comprobantes y contabilidad del mes.', i: 'money' },
  { rol: 'academica', d: 'Programas, cohortes, estudiantes, agenda y comunicados.', i: 'cap' },
  { rol: 'soporte', d: 'Ayuda a estudiantes: pagos, agenda, leads y marketing.', i: 'msg' },
]

export default async function VerComo({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const real = await miPerfilReal()
  if (!real || real.rol !== 'direccion') redirect('/')
  const { q = '' } = await searchParams
  const db = await supabaseServer()
  const limpio = q.replace(/[%,()]/g, '').slice(0, 60)
  let est = db.from('perfiles').select('id,nombre,email').eq('rol', 'estudiante').order('created_at', { ascending: false }).limit(30)
  if (limpio) est = est.or(`nombre.ilike.%${limpio}%,email.ilike.%${limpio}%`)
  const [{ data: estudiantes }, { data: profesores }] = await Promise.all([
    est,
    db.from('perfiles').select('id,nombre,email').eq('rol', 'profesor').order('nombre'),
  ])

  return (
    <>
      <div className="ph">
        <div><span className="s">Solo Dirección</span><h1>Ver como</h1>
          <span className="s">Mira la plataforma exactamente como la ve otra persona. Es solo lectura: no se puede cambiar nada mientras estás en esta vista.</span></div>
        <form action={salirVista}><button className="btn btn-out btn-sm">Volver a mi vista</button></form>
      </div>

      <div className="box" style={{ marginBottom: 16 }}>
        <div className="bh"><h3>Equipo</h3></div>
        <div className="grid2">
          {EQUIPO.map((e) => (
            <form key={e.rol} action={verComo} className="row" style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 14, alignItems: 'flex-start' }}>
              <input type="hidden" name="rol" value={e.rol} />
              <span style={{ width: 42, height: 42, borderRadius: 10, background: 'var(--mint-2)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon n={e.i} /></span>
              <div style={{ flex: 1 }}><b style={{ color: 'var(--ink)' }}>{ROLES[e.rol]}</b><div className="muted" style={{ fontSize: 13.5 }}>{e.d}</div></div>
              <button className="btn btn-navy btn-sm">Ver</button>
            </form>
          ))}
        </div>
      </div>

      <div className="grid2" style={{ alignItems: 'start' }}>
        <div className="box">
          <div className="bh"><h3>Como estudiante</h3></div>
          <form action={verComo} className="li" style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 12, marginBottom: 12 }}>
            <input type="hidden" name="yo" value="estudiante" />
            <span className="av-s">{iniciales(real.nombre || real.email || '?')}</span>
            <div className="t"><b>Yo como estudiante</b><span>Usa tu propia cuenta: inscríbete, paga y toma clases para probar todo.</span></div>
            <button className="btn btn-green btn-sm">Entrar</button>
          </form>
          <form className="row" style={{ marginBottom: 8 }}>
            <input name="q" className="inp" defaultValue={q} placeholder="Buscar por nombre o correo" aria-label="Buscar estudiante" style={{ flex: 1 }} />
            <button className="btn btn-out btn-sm">Buscar</button>
          </form>
          <div className="list">
            {(estudiantes ?? []).map((p) => (
              <form key={p.id} action={verComo} className="li">
                <input type="hidden" name="persona" value={p.id} />
                <span className="av-s">{iniciales(p.nombre || p.email || '?')}</span>
                <div className="t"><b>{p.nombre}</b><span>{p.email}</span></div>
                <button className="btn btn-green btn-sm">Ver como</button>
              </form>
            ))}
            {!(estudiantes ?? []).length ? <p className="empty">{q ? 'Nadie coincide con la búsqueda.' : 'Todavía no hay estudiantes registrados.'}</p> : null}
          </div>
        </div>
        <div className="box">
          <div className="bh"><h3>Como profesor</h3></div>
          <div className="list">
            {(profesores ?? []).map((p) => (
              <form key={p.id} action={verComo} className="li">
                <input type="hidden" name="persona" value={p.id} />
                <span className="av-s">{iniciales(p.nombre || p.email || '?')}</span>
                <div className="t"><b>{p.nombre}</b><span>{p.email}</span></div>
                <button className="btn btn-green btn-sm">Ver como</button>
              </form>
            ))}
            {!(profesores ?? []).length ? <p className="empty">Todavía no hay profesores. Dales el rol en Usuarios y roles.</p> : null}
          </div>
        </div>
      </div>
    </>
  )
}
