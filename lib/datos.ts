import { cookies } from 'next/headers'
import { cache } from 'react'
import { supabasePublico } from './supabase/publico'
import type { Moneda } from './formato'

export type Programa = {
  id: string; slug: string; nombre: string; tipo: string; etiqueta: string | null; tagline: string | null
  descripcion: string | null; imagen: string | null; precio_usd: number | null; precio_ejemplo: boolean
  sesiones: number | null; publicado: boolean; acepta_tarjeta: boolean; formas_pago: string[]; orden: number
}

export const tasaDop = cache(async (): Promise<number> => {
  try {
    const { data } = await supabasePublico().from('ajustes').select('valor').eq('clave', 'tasa_dop').maybeSingle()
    const n = Number(data?.valor)
    return n > 0 ? n : 63
  } catch {
    return 63
  }
})

export async function monedaElegida(): Promise<Moneda> {
  const c = (await cookies()).get('moneda')?.value
  return c === 'RD$' ? 'RD$' : 'US$'
}

export const programasPublicos = cache(async (): Promise<Programa[]> => {
  try {
    const { data } = await supabasePublico().from('programas').select('*').eq('publicado', true).order('orden')
    return (data as Programa[]) ?? []
  } catch {
    return []
  }
})
