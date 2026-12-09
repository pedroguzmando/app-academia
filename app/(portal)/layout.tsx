import { Shell, type NavGrupo } from '@/components/Shell'
import { exigir, puedeVer, ROLES, SECCIONES } from '@/lib/auth'
import { iniciales } from '@/lib/formato'
import { salirVista } from './ver-como/actions'

const CORTO: Record<string, string> = {
  '/panel': 'Resumen', '/panel/leads': 'Leads', '/panel/comprobantes': 'Pagos', '/panel/agenda': 'Agenda',
  '/panel/programas': 'Programas', '/panel/estudiantes': 'Alumnos', '/panel/contabilidad': 'Finanzas',
  '/panel/comunicados': 'Avisos', '/panel/marketing': 'Marketing', '/panel/usuarios': 'Usuarios',
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const yo = await exigir()
  let grupos: NavGrupo[]
  if (yo.rol === 'estudiante') {
    grupos = [{ grupo: '', items: [
      { href: '/estudiante', label: 'Mis programas', icon: 'home', corto: 'Inicio' },
      { href: '/estudiante/catalogo', label: 'Inscribirme', icon: 'cap', corto: 'Programas' },
      { href: '/estudiante/pagos', label: 'Pagos y comprobantes', icon: 'card', corto: 'Pagos' },
    ] }]
  } else if (yo.rol === 'profesor') {
    grupos = [{ grupo: '', items: [{ href: '/profesor', label: 'Mis cohortes', icon: 'users', corto: 'Cohortes' }] }]
  } else {
    grupos = SECCIONES.map((g) => ({
      grupo: g.grupo,
      items: g.items.filter((i) => puedeVer(yo.rol, i.roles)).map((i) => ({ href: i.href, label: i.label, icon: i.icon, corto: CORTO[i.href] })),
    })).filter((g) => g.items.length)
  }
  // Dirección siempre tiene a mano «Ver como», incluso mientras está viendo como otra persona.
  if (yo.real.rol === 'direccion') grupos.push({ grupo: 'Dirección', items: [{ href: '/ver-como', label: 'Ver como…', icon: 'eye', corto: 'Ver como' }] })
  const banner = yo.modoEstudiante ? (
    <div className="vista" role="status">
      <span><b>Estás en modo estudiante con tu propia cuenta.</b> Aquí sí se guarda lo que hagas: inscripciones, pagos y progreso.</span>
      <span className="row">
        <form action={salirVista}><button className="btn btn-sm btn-green">Volver al panel</button></form>
      </span>
    </div>
  ) : yo.viendoComo ? (
    <div className="vista" role="status">
      <span><b>Estás viendo como {yo.id === yo.real.id ? ROLES[yo.rol] : `${yo.nombre} (${ROLES[yo.rol]})`}.</b> Solo lectura: nada se guarda en esta vista.</span>
      <span className="row">
        <a className="btn btn-sm btn-white" href="/ver-como">Cambiar</a>
        <form action={salirVista}><button className="btn btn-sm btn-green">Volver a mi vista</button></form>
      </span>
    </div>
  ) : null
  return (
    <Shell grupos={grupos} nombre={yo.nombre || yo.email || 'Usuario'} rolLabel={ROLES[yo.rol] + ' · Guzmán Academy'} iniciales={iniciales(yo.nombre || yo.email || '?')} banner={banner}>
      {children}
    </Shell>
  )
}
