import { NextResponse } from 'next/server'
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_MAX_AGE } from '@/lib/admin-session'
import { createAdminSessionCookie, verifyAdminIdToken } from '@/lib/firebase-admin'
import { authorizeAdmin, requireSameOrigin } from '@/lib/admin-api'
import { cookies } from 'next/headers'

const expiresIn = ADMIN_SESSION_MAX_AGE * 1000

export async function GET() {
  const authorizationError = await authorizeAdmin()
  if (authorizationError) return authorizationError
  return NextResponse.json({ authenticated: true })
}

export async function POST(request: Request) {
  const originError = requireSameOrigin(request)
  if (originError) return originError

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 })
  }

  if (
    !body ||
    typeof body !== 'object' ||
    !('idToken' in body) ||
    typeof body.idToken !== 'string' ||
    body.idToken.length > 10_000
  ) {
    return NextResponse.json({ error: 'Falta el token de Firebase.' }, { status: 400 })
  }

  try {
    const user = await verifyAdminIdToken(body.idToken)
    if (!user) {
      return NextResponse.json(
        { error: 'La cuenta no tiene acceso administrativo.' },
        { status: 403 },
      )
    }

    const sessionCookie = await createAdminSessionCookie(body.idToken, expiresIn)
    const cookieStore = await cookies()
    cookieStore.set(ADMIN_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: ADMIN_SESSION_MAX_AGE,
    })

    return NextResponse.json({ authenticated: true })
  } catch (error) {
    console.error('Could not create admin session:', error)
    return NextResponse.json(
      { error: 'No se pudo iniciar la sesión administrativa.' },
      { status: 500 },
    )
  }
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_SESSION_COOKIE)
  return NextResponse.json({ authenticated: false })
}
