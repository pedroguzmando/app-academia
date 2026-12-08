'use client'
import { useRef } from 'react'

/** Select que envía su formulario al cambiar (para mover estados sin un botón extra). */
export function AutoSelect({ action, name, value, options, hidden, label }: {
  action: (fd: FormData) => Promise<void>
  name: string
  value: string
  options: [string, string][]
  hidden: Record<string, string>
  label: string
}) {
  const ref = useRef<HTMLFormElement>(null)
  return (
    <form action={action} ref={ref}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="sr">{label}</label>
      <select name={name} defaultValue={value} className="inp" style={{ minHeight: 36, padding: '4px 10px', fontSize: 13.5 }} aria-label={label} onChange={() => ref.current?.requestSubmit()}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </form>
  )
}

/** Botón de confirmación antes de una acción destructiva. */
export function ConfirmButton({ children, msg, className }: { children: React.ReactNode; msg: string; className?: string }) {
  return (
    <button className={className} onClick={(e) => { if (!confirm(msg)) e.preventDefault() }}>{children}</button>
  )
}
