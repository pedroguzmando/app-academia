'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon } from './Icon'

export type NavItem = { href: string; label: string; icon: string; corto?: string }
export type NavGrupo = { grupo: string; items: NavItem[] }

export function Shell({ grupos, nombre, rolLabel, iniciales, banner, children }: {
  grupos: NavGrupo[]; nombre: string; rolLabel: string; iniciales: string; banner?: React.ReactNode; children: React.ReactNode
}) {
  const path = usePathname() || '/'
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const todos = grupos.flatMap((g) => g.items)
  // El ítem activo es el de ruta más larga que coincide.
  const activo = todos.filter((i) => path === i.href || path.startsWith(i.href + '/')).sort((a, b) => b.href.length - a.href.length)[0]?.href
  const titulo = todos.find((i) => i.href === activo)?.label || 'Guzmán Academy'
  const abajo = todos.slice(0, 4)
  if (activo && !abajo.some((i) => i.href === activo)) abajo[3] = todos.find((i) => i.href === activo)!

  return (
    <div className={'shell' + (open ? ' open' : '')} onClick={(e) => { if (open && e.target === e.currentTarget) setOpen(false) }}>
      <aside className="side" aria-label="Menú">
        <Link className="brand" href="/">
          <img src="/img/logo_icon.png" alt="" style={{ width: 40, height: 40 }} />
          <span><b>Guzmán Academy</b><small>Millstone Core</small></span>
        </Link>
        <div className="who">
          <span className="av">{iniciales}</span>
          <div><b>{nombre}</b><span>{rolLabel}</span></div>
        </div>
        {grupos.map((g) => (
          <div key={g.grupo}>
            {g.grupo ? <h6>{g.grupo}</h6> : null}
            {g.items.map((i) => (
              <Link key={i.href} href={i.href} className={'it' + (activo === i.href ? ' on' : '')} aria-current={activo === i.href ? 'page' : undefined}>
                <Icon n={i.icon} />{i.label}
              </Link>
            ))}
          </div>
        ))}
        <div className="bot">
          <form action="/auth/salir" method="post">
            <button className="it" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'none', border: 0, color: '#D5DEE8', fontWeight: 700, cursor: 'pointer', width: '100%' }}>
              <Icon n="out" />Salir
            </button>
          </form>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="mbar">
          <button onClick={() => setOpen(true)} aria-label="Abrir menú"><Icon n="menu" /></button>
          <b>{titulo}</b>
        </div>
        {banner}
        <main className="main">{children}</main>
      </div>
      <nav className="bnav" aria-label="Navegación rápida">
        {abajo.map((i) => (
          <Link key={i.href} href={i.href} className={activo === i.href ? 'on' : ''}><Icon n={i.icon} />{i.corto || i.label}</Link>
        ))}
        <button onClick={() => setOpen(true)} aria-label="Más secciones"><Icon n="more" />Más</button>
      </nav>
    </div>
  )
}
