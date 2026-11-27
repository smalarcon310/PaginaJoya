import { NextResponse } from 'next/server'
import type { CategoryRow, ProductRow, ShopSettingsRow } from '@/lib/catalog-types'
import {
  hasOnlyKeys,
  isRecord,
  isValidSlug,
  isValidUUID,
  normalizePublicURL,
  normalizeStorageURL,
  textValue,
  authorizeAdmin,
  requireSameOrigin,
} from '@/lib/admin-api'
import { getAdminSupabaseClient } from '@/lib/supabase'

type CategoryInput = Pick<CategoryRow, 'name' | 'slug' | 'description' | 'image_url' | 'sort_order'>
type ProductInput = Pick<
  ProductRow,
  | 'name'
  | 'slug'
  | 'description'
  | 'price'
  | 'category_id'
  | 'image_url'
  | 'availability'
  | 'badge'
  | 'is_demo'
  | 'is_active'
  | 'sort_order'
>
type SettingsInput = Pick<
  ShopSettingsRow,
  'whatsapp_number' | 'instagram_url' | 'facebook_url' | 'contact_email' | 'contact_city'
>

const categoryKeys = ['name', 'slug', 'description', 'image_url', 'sort_order']
const productKeys = [
  'name',
  'slug',
  'description',
  'price',
  'category_id',
  'image_url',
  'availability',
  'badge',
  'is_demo',
  'is_active',
  'sort_order',
]
const settingsKeys = [
  'whatsapp_number',
  'instagram_url',
  'facebook_url',
  'contact_email',
  'contact_city',
]

function isSortOrder(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === 'number' && value >= 0
}

function isAvailability(value: unknown): value is ProductInput['availability'] {
  return value === 'available' || value === 'low' || value === 'sold-out'
}

function isBadge(value: unknown): value is ProductInput['badge'] {
  return (
    value === null ||
    value === 'new' ||
    value === 'featured' ||
    value === 'sale' ||
    value === 'bestseller'
  )
}

function parseCategory(value: unknown): CategoryInput | null {
  if (!isRecord(value) || !hasOnlyKeys(value, categoryKeys)) return null
  const imageURL = normalizeStorageURL(value.image_url)
  if (
    !textValue(value.name, 120) ||
    !isValidSlug(value.slug) ||
    !textValue(value.description, 2000, true) ||
    imageURL === undefined ||
    !isSortOrder(value.sort_order)
  ) {
    return null
  }
  return {
    name: value.name.trim(),
    slug: value.slug,
    description: value.description,
    image_url: imageURL,
    sort_order: value.sort_order,
  }
}

function parseProduct(value: unknown): ProductInput | null {
  if (!isRecord(value) || !hasOnlyKeys(value, productKeys)) return null
  const imageURL = normalizeStorageURL(value.image_url)
  if (
    !textValue(value.name, 120) ||
    !isValidSlug(value.slug) ||
    !textValue(value.description, 5000) ||
    typeof value.price !== 'number' ||
    !Number.isFinite(value.price) ||
    value.price < 0 ||
    !isValidUUID(value.category_id) ||
    imageURL === undefined ||
    !isAvailability(value.availability) ||
    !isBadge(value.badge) ||
    typeof value.is_demo !== 'boolean' ||
    typeof value.is_active !== 'boolean' ||
    !isSortOrder(value.sort_order)
  ) {
    return null
  }
  return {
    name: value.name.trim(),
    slug: value.slug,
    description: value.description.trim(),
    price: value.price,
    category_id: value.category_id,
    image_url: imageURL,
    availability: value.availability,
    badge: value.badge,
    is_demo: value.is_demo,
    is_active: value.is_active,
    sort_order: value.sort_order,
  }
}

function parseSettings(value: unknown): SettingsInput | null {
  if (!isRecord(value) || !hasOnlyKeys(value, settingsKeys)) return null
  const instagramURL = normalizePublicURL(value.instagram_url)
  const facebookURL = normalizePublicURL(value.facebook_url)
  if (
    !textValue(value.whatsapp_number, 30, true) ||
    instagramURL === undefined ||
    facebookURL === undefined ||
    !textValue(value.contact_email, 254, true) ||
    (value.contact_email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contact_email)) ||
    !textValue(value.contact_city, 120, true)
  ) {
    return null
  }
  return {
    whatsapp_number: value.whatsapp_number.trim(),
    instagram_url: instagramURL ?? '',
    facebook_url: facebookURL ?? '',
    contact_email: value.contact_email.trim(),
    contact_city: value.contact_city.trim(),
  }
}

export async function GET() {
  const authorizationError = await authorizeAdmin()
  if (authorizationError) return authorizationError

  try {
    const supabase = getAdminSupabaseClient()
    const [products, categories, settings] = await Promise.all([
      supabase.from('products').select('*').order('sort_order'),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('shop_settings').select('*').eq('id', 1).maybeSingle(),
    ])
    const error = products.error ?? categories.error ?? settings.error
    if (error) throw error
    return NextResponse.json({
      products: products.data ?? [],
      categories: categories.data ?? [],
      settings: settings.data,
    })
  } catch (error) {
    console.error('Could not load admin catalog:', error)
    return NextResponse.json(
      { error: 'No se pudo cargar el catálogo administrativo.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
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
  if (
    !isRecord(body) ||
    !hasOnlyKeys(body, ['resource', 'record']) ||
    typeof body.resource !== 'string'
  ) {
    return NextResponse.json({ error: 'Falta el recurso del catálogo.' }, { status: 400 })
  }

  try {
    const supabase = getAdminSupabaseClient()
    if (body.resource === 'products' || body.resource === 'categories') {
      const input =
        body.resource === 'products' ? parseProduct(body.record) : parseCategory(body.record)
      if (!input) {
        return NextResponse.json(
          { error: 'Los datos del registro son inválidos.' },
          { status: 400 },
        )
      }

      const result =
        body.resource === 'products'
          ? await supabase.from('products').insert(input).select('*').single()
          : await supabase.from('categories').insert(input).select('*').single()
      if (result.error) throw result.error
      return NextResponse.json({ data: result.data }, { status: 201 })
    }

    if (body.resource === 'settings') {
      const input = parseSettings(body.record)
      if (!input) {
        return NextResponse.json(
          { error: 'La configuración de la tienda es inválida.' },
          { status: 400 },
        )
      }
      const { data, error } = await supabase
        .from('shop_settings')
        .upsert({ id: 1, ...input })
        .select('*')
        .single()
      if (error) throw error
      return NextResponse.json({ data })
    }
  } catch (error) {
    console.error('Could not create catalog record:', error)
    return NextResponse.json(
      { error: 'No se pudo guardar el registro. Revisa si el slug ya existe.' },
      { status: 500 },
    )
  }

  return NextResponse.json({ error: 'Recurso desconocido.' }, { status: 400 })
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
  if (
    !isRecord(body) ||
    !hasOnlyKeys(body, ['resource', 'id', 'record']) ||
    typeof body.resource !== 'string'
  ) {
    return NextResponse.json({ error: 'Falta el recurso del catálogo.' }, { status: 400 })
  }

  if (!isValidUUID(body.id) || (body.resource !== 'products' && body.resource !== 'categories')) {
    return NextResponse.json({ error: 'El identificador o recurso no es válido.' }, { status: 400 })
  }

  const input =
    body.resource === 'products' ? parseProduct(body.record) : parseCategory(body.record)
  if (!input) {
    return NextResponse.json({ error: 'Los datos del registro son inválidos.' }, { status: 400 })
  }

  try {
    const supabase = getAdminSupabaseClient()
    const result =
      body.resource === 'products'
        ? await supabase.from('products').update(input).eq('id', body.id).select('*').single()
        : await supabase.from('categories').update(input).eq('id', body.id).select('*').single()
    if (result.error) throw result.error
    return NextResponse.json({ data: result.data })
  } catch (error) {
    console.error('Could not update catalog record:', error)
    return NextResponse.json(
      { error: 'No se pudo actualizar el registro. Revisa si el slug ya existe.' },
      { status: 500 },
    )
  }
}

export async function DELETE(request: Request) {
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
  if (
    !isRecord(body) ||
    !hasOnlyKeys(body, ['resource', 'id']) ||
    !isValidUUID(body.id) ||
    (body.resource !== 'products' && body.resource !== 'categories')
  ) {
    return NextResponse.json({ error: 'El identificador o recurso no es válido.' }, { status: 400 })
  }

  try {
    const supabase = getAdminSupabaseClient()
    const result =
      body.resource === 'products'
        ? await supabase.from('products').delete().eq('id', body.id)
        : await supabase.from('categories').delete().eq('id', body.id)
    if (result.error) throw result.error
    return NextResponse.json({ deleted: true })
  } catch (error) {
    console.error('Could not delete catalog record:', error)
    return NextResponse.json(
      {
        error: 'No se pudo eliminar. Puede que la categoría todavía tenga productos asociados.',
      },
      { status: 409 },
    )
  }
}
