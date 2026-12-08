import { exigir, ROLES, type Rol } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { fecha, iniciales } from '@/lib/formato'
import { tasaDop } from '@/lib/datos'
import { AutoSelect } from '@/components/AutoSelect'
import { cambiarRol, guardarTasa } from '../actions'

export const metadata = { title: 'Usuarios y roles' }

export default async function Usuarios({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const yo = await exigir([])
  const { q = '' } = await searchParams
  const db = await supabaseServer()
  let consulta = db.from('perfiles').select('id,nombre,email,rol,created_at').order('created_at', { ascending: false }).limit(200)
  if (q) consulta = consulta.or(`nombre.ilike.%${q.replace(/[%,()]/g, '')}%,email.ilike.%${q.replace(/[%,()]/g, '')}%`)
  const [{ data }, tasa] = await Promise.all([consulta, tasaDop()])
  const opciones = (Object.keys(ROLES) as Rol[]).map((r) => [r, ROLES[r]] as [string, string])
  return (
    <>
      <div className="ph"><div><h1>Usuarios y roles</h1><span className="s">Todos entran como estudiantes. Aquí le das a cada persona del equipo su rol.</span></div>
        <form className="row"><input name="q" className="inp" defaultValue={q} placeholder="Buscar" style={{ width: 220 }} aria-label="Buscar" /><button className="btn btn-navy btn-sm">Buscar</button></form>
      </div>
      <div className="split s21">
        <div className="box tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Persona</th><th>Desde</th><th>Rol</th></tr></thead>
            <tbody>
              {(data ?? []).map((u) => (
                <tr key={u.id}>
                  <td><div className="row"><span className="av-s">{iniciales(u.nombre || u.email || '?')}</span><div><b>{u.nombre}</b><div className="muted" style={{ fontSize: 12.5 }}>{u.email}</div></div></div></td>
                  <td>{fecha(u.created_at)}</td>
                  <td style={{ minWidth: 200 }}>{u.id === yo.id ? <span className="tag t-navy">{ROLES[u.rol as Rol]} (tú)</span> : <AutoSelect action={cambiarRol} name="rol" value={u.rol} hidden={{ id: u.id }} label={`Rol de ${u.nombre}`} options={opciones} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form action={guardarTasa} className="box">
          <div className="bh"><h3>Tasa de referencia</h3></div>
          <p className="muted" style={{ fontSize: 14 }}>Se usa para mostrar precios en pesos en el sitio y para convertir pagos en RD$.</p>
          <div className="fld"><label htmlFor="tasa">RD$ por US$1</label><input id="tasa" name="tasa" type="number" min="1" step="0.01" defaultValue={tasa} /></div>
          <button className="btn btn-navy btn-sm" style={{ marginTop: 12 }}>Guardar tasa</button>
        </form>
      </div>
    </>
  )
}
