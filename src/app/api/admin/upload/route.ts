import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { authorizeAdmin, hasOnlyKeys, isRecord, requireSameOrigin } from '@/lib/admin-api'
import { getAdminSupabaseClient } from '@/lib/supabase'

const allowedTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
}
const maxBytes = 8 * 1024 * 1024

export async function POST(request: Request) {
  const originError = requireSameOrigin(request)
  if (originError) return originError

  const authorizationError = await authorizeAdmin()
  if (authorizationError) return authorizationError

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Solicitud de imagen inválida.' }, { status: 400 })
  }
  if (
    !isRecord(body) ||
    !hasOnlyKeys(body, ['type', 'size']) ||
    typeof body.type !== 'string' ||
    !Object.hasOwn(allowedTypes, body.type) ||
    typeof body.size !== 'number' ||
    !Number.isSafeInteger(body.size) ||
    body.size <= 0 ||
    body.size > maxBytes
  ) {
    return NextResponse.json({ error: 'Usa JPG, PNG, WebP o AVIF de hasta 8 MB.' }, { status: 400 })
  }

  try {
    const supabase = getAdminSupabaseClient()
    const path = `${randomUUID()}.${allowedTypes[body.type]}`
    const { data: signedUpload, error } = await supabase.storage
      .from('catalog')
      .createSignedUploadUrl(path)
    if (error) throw error

    const { data } = supabase.storage.from('catalog').getPublicUrl(path)
    return NextResponse.json(
      { path, token: signedUpload.token, url: data.publicUrl },
      { status: 201 },
    )
  } catch (error) {
    console.error('Could not upload catalog image:', error)
    return NextResponse.json(
      { error: 'No se pudo subir la imagen a Supabase Storage.' },
      { status: 500 },
    )
  }
}
