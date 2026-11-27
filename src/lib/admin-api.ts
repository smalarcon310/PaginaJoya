import { NextResponse } from 'next/server'
import { getAdminSession } from './admin-session'

export async function authorizeAdmin() {
  try {
    const user = await getAdminSession()
    if (user) return null
    return NextResponse.json(
      { error: 'Debes iniciar sesión con una cuenta administradora.' },
      { status: 401 },
    )
  } catch (error) {
    console.error('Could not verify admin session:', error)
    return NextResponse.json(
      { error: 'La autenticación administrativa no está configurada.' },
      { status: 500 },
    )
  }
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const forwardedHost = request.headers.get('x-forwarded-host')
  const host = (forwardedHost ?? request.headers.get('host'))?.split(',')[0].trim()
  const forwardedProtocol = request.headers.get('x-forwarded-proto')
  const protocol =
    forwardedProtocol?.split(',')[0].trim() || new URL(request.url).protocol.replace(':', '')

  if (!origin || !host || origin !== `${protocol}://${host}`) {
    return NextResponse.json({ error: 'Origen de solicitud no permitido.' }, { status: 403 })
  }
  return null
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function hasOnlyKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key))
}

export function isValidSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}

export function isValidUUID(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  )
}

export function normalizeStorageURL(value: unknown): string | null | undefined {
  const imageURL = normalizePublicURL(value)
  if (imageURL === null || imageURL === undefined) return imageURL

  const configuredURL = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!configuredURL) return undefined

  try {
    const url = new URL(imageURL)
    const storageOrigin = new URL(configuredURL).origin
    return url.origin === storageOrigin &&
      url.pathname.startsWith('/storage/v1/object/public/catalog/')
      ? imageURL
      : undefined
  } catch {
    return undefined
  }
}

export function normalizePublicURL(value: unknown): string | null | undefined {
  if (value === null || value === '') return null
  if (typeof value !== 'string') return undefined

  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.toString() : undefined
  } catch {
    return undefined
  }
}

export function textValue(value: unknown, maxLength: number, allowEmpty = false): value is string {
  return (
    typeof value === 'string' &&
    value.length <= maxLength &&
    (allowEmpty || value.trim().length > 0)
  )
}
