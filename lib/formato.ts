export const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'https://demo.pedroguzman.do'
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://app.pedroguzman.do'

export type Moneda = 'US$' | 'RD$'

export function dinero(usd: number | null | undefined, moneda: Moneda = 'US$', tasa = 63) {
  if (usd == null) return 'Cotización'
  if (moneda === 'RD$') return 'RD$' + Math.round(usd * tasa).toLocaleString('en-US')
  return 'US$' + Number(usd).toLocaleString('en-US', { minimumFractionDigits: usd % 1 ? 2 : 0, maximumFractionDigits: 2 })
}

/** Monto guardado en su propia moneda (pagos). */
export function monto(n: number, moneda: string) {
  return (moneda === 'DOP' ? 'RD$' : 'US$') + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

const TZ = 'America/Santo_Domingo'
export function fecha(d: string | Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('es-DO', { timeZone: TZ, ...opts }).format(new Date(d))
}
export function cap(s: string) {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s
}
export function hora(d: string | Date) {
  return new Intl.DateTimeFormat('es-DO', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(d))
}
export function hoyRD() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  return p // AAAA-MM-DD
}

export function iniciales(nombre: string) {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join('') || '?'
}

export const ESTADO_LEAD: Record<string, string> = {
  nuevo: 'Nuevo', contactado: 'Contactado', agendado: 'Diagnóstico agendado', inscrito: 'Inscrito', perdido: 'Perdido',
}
export const ESTADO_INSC: Record<string, string> = {
  pendiente_pago: 'Pago pendiente', activa: 'Activa', completada: 'Completada', cancelada: 'Cancelada',
}
export const TIPO_PROG: Record<string, string> = {
  mentoria: 'Mentoría', curso: 'Curso online', inhouse: 'Para empresas', evento: 'Evento', libro: 'Libro',
}

/** Valor de <input type="datetime-local"> en hora de RD (UTC-4, sin horario de verano) → ISO. */
export function desdeLocalRD(v: string) {
  if (!v) return null
  const conSeg = /T\d{2}:\d{2}$/.test(v) ? v + ':00' : v
  const d = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(conSeg) ? conSeg : conSeg + '-04:00')
  return isNaN(d.getTime()) ? null : d.toISOString()
}
