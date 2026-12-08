import { exigir } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'
import { fecha } from '@/lib/formato'
import { publicarComunicado } from '../actions'

export const metadata = { title: 'Comunicados' }

export default async function Comunicados() {
  await exigir(['academica', 'ventas', 'soporte'])
  const db = await supabaseServer()
  const [{ data }, { data: progs }] = await Promise.all([
    db.from('comunicados').select('id,titulo,cuerpo,created_at,programas(nombre),perfiles(nombre)').order('created_at', { ascending: false }).limit(50),
    db.from('programas').select('id,nombre').in('tipo', ['mentoria', 'curso']).order('orden'),
  ])
  type C = { id: string; titulo: string; cuerpo: string; created_at: string; programas: { nombre: string } | null; perfiles: { nombre: string } | null }
  return (
    <>
      <div className="ph"><div><h1>Comunicados</h1><span className="s">Avisos que ven los estudiantes en su app.</span></div></div>
      <div className="grid2" style={{ alignItems: 'start' }}>
        <form action={publicarComunicado} className="box">
          <div className="bh"><h3>Nuevo comunicado</h3></div>
          <div className="fld"><label htmlFor="ct">Título</label><input id="ct" name="titulo" required /></div>
          <div className="fld"><label htmlFor="cp">Para</label><select id="cp" name="programa_id"><option value="">Todos los estudiantes</option>{(progs ?? []).map((p) => <option key={p.id} value={p.id}>Estudiantes de {p.nombre}</option>)}</select></div>
          <div className="fld"><label htmlFor="cc">Mensaje</label><textarea id="cc" name="cuerpo" required style={{ minHeight: 140 }} /></div>
          <button className="btn btn-green btn-block" style={{ marginTop: 16 }}>Publicar</button>
        </form>
        <div className="stack">
          {((data ?? []) as unknown as C[]).map((c) => (
            <article className="box" key={c.id}>
              <div className="row between wrap"><b style={{ color: 'var(--ink)', fontSize: 17 }}>{c.titulo}</b><span className="tag">{c.programas?.nombre ?? 'Todos'}</span></div>
              <p style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}>{c.cuerpo}</p>
              <small className="muted">{fecha(c.created_at)} · {c.perfiles?.nombre}</small>
            </article>
          ))}
          {!(data ?? []).length ? <p className="box empty">Todavía no hay comunicados.</p> : null}
        </div>
      </div>
    </>
  )
}
