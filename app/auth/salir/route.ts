import { NextResponse, type NextRequest } from 'next/server'
import { urlPropia } from '@/lib/url'
import { supabaseServer } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = await supabaseServer()
  await supabase.auth.signOut()
  return NextResponse.redirect(urlPropia(req, '/login'), 303)
}
