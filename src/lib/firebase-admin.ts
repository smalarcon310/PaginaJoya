import 'server-only'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { FirebaseAuthError, getAuth, type DecodedIdToken } from 'firebase-admin/auth'

function adminAuth() {
  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY are required.',
    )
  }

  const app =
    getApps().find((candidate) => candidate.name === 'mavi-admin') ??
    initializeApp(
      {
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      },
      'mavi-admin',
    )

  return getAuth(app)
}

function isAllowedAdmin(uid: string): boolean {
  const allowedUIDs = process.env.ADMIN_FIREBASE_UIDS?.split(',')
    .map((value) => value.trim())
    .filter(Boolean)

  if (!allowedUIDs?.length) {
    throw new Error('ADMIN_FIREBASE_UIDS must contain at least one Firebase UID.')
  }

  return allowedUIDs.includes(uid)
}

function isInvalidCredential(error: unknown): boolean {
  if (!(error instanceof FirebaseAuthError)) return false
  return new Set([
    'auth/argument-error',
    'auth/id-token-expired',
    'auth/id-token-revoked',
    'auth/invalid-id-token',
    'auth/invalid-session-cookie',
    'auth/session-cookie-expired',
    'auth/session-cookie-revoked',
  ]).has(error.code)
}

export async function verifyAdminIdToken(token: string): Promise<DecodedIdToken | null> {
  const auth = adminAuth()
  let decoded: DecodedIdToken
  try {
    decoded = await auth.verifyIdToken(token, true)
  } catch (error) {
    if (isInvalidCredential(error)) return null
    throw error
  }

  return isAllowedAdmin(decoded.uid) ? decoded : null
}

export async function verifyAdminSessionCookie(cookie: string): Promise<DecodedIdToken | null> {
  const auth = adminAuth()
  let decoded: DecodedIdToken
  try {
    decoded = await auth.verifySessionCookie(cookie, true)
  } catch (error) {
    if (isInvalidCredential(error)) return null
    throw error
  }

  return isAllowedAdmin(decoded.uid) ? decoded : null
}

export function createAdminSessionCookie(token: string, expiresIn: number) {
  return adminAuth().createSessionCookie(token, { expiresIn })
}
