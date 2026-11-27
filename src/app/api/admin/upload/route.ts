import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { authorizeAdmin, requireSameOrigin } from '@/lib/admin-api'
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

  const formData = await request.formData()
  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Selecciona una imagen.' }, { status: 400 })
  }
  const extension = allowedTypes[file.type]
  if (!extension || file.size === 0 || file.size > maxBytes) {
    return NextResponse.json({ error: 'Usa JPG, PNG, WebP o AVIF de hasta 8 MB.' }, { status: 400 })
  }

  try {
    const supabase = getAdminSupabaseClient()
    const path = `${randomUUID()}.${extension}`
    const { error } = await supabase.storage
      .from('catalog')
      .upload(path, file, { contentType: file.type, upsert: false })
    if (error) throw error

    const { data } = supabase.storage.from('catalog').getPublicUrl(path)
    return NextResponse.json({ url: data.publicUrl }, { status: 201 })
  } catch (error) {
    console.error('Could not upload catalog image:', error)
    return NextResponse.json(
      { error: 'No se pudo subir la imagen a Supabase Storage.' },
      { status: 500 },
    )
  }
}
