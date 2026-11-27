import { NextResponse } from 'next/server'
import {
  authorizeAdmin,
  hasOnlyKeys,
  isRecord,
  normalizeStorageURL,
  requireSameOrigin,
} from '@/lib/admin-api'
import { getAdminSupabaseClient } from '@/lib/supabase'
import { defaultStoreContent, type StoreContent, type StoreContentKey } from '@/lib/store-content'

const keys = Object.keys(defaultStoreContent) as StoreContentKey[]

function isSafeLink(value: string) {
  if (/^#[a-zA-Z][a-zA-Z0-9_-]*$/.test(value)) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

function parseContent(value: unknown): StoreContent | null {
  if (!isRecord(value) || !hasOnlyKeys(value, keys)) return null
  const content = { ...defaultStoreContent }
  for (const key of keys) {
    const field = value[key]
    if (typeof field !== 'string' || field.length > 5000) return null
    if ((key === 'hero_link' || key === 'feature_link') && !isSafeLink(field)) return null
    if ((key === 'hero_image' || key === 'feature_image') && field && !normalizeStorageURL(field)) {
      return null
    }
    content[key] = field
  }
  return content
}

export async function GET() {
  const authorizationError = await authorizeAdmin()
  if (authorizationError) return authorizationError

  try {
    const { data, error } = await getAdminSupabaseClient()
      .from('store_content')
      .select('content')
      .eq('id', 1)
      .maybeSingle()
    if (error) throw error
    return NextResponse.json({ content: { ...defaultStoreContent, ...data?.content } })
  } catch (error) {
    console.error('Could not load store content:', error)
    return NextResponse.json(
      {
        error:
          'No se pudo cargar el contenido de la página. Comprueba la configuración de Supabase y la migración.',
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: Request) {
  const originError = requireSameOrigin(request)
  if (originError) return originError
  const authorizationError = await authorizeAdmin()
  if (authorizationError) return authorizationError

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 })
  }
  const content = parseContent(body)
  if (!content) {
    return NextResponse.json(
      {
        error:
          'Contenido inválido. Los enlaces deben ser HTTPS o una sección como #catalogo, y las imágenes deben estar en Supabase Storage.',
      },
      { status: 400 },
    )
  }

  try {
    const { error } = await getAdminSupabaseClient()
      .from('store_content')
      .upsert({ id: 1, content })
    if (error) throw error
    return NextResponse.json({ saved: true })
  } catch (error) {
    console.error('Could not save store content:', error)
    return NextResponse.json(
      { error: 'No se pudo guardar el contenido de la página.' },
      { status: 500 },
    )
  }
}
