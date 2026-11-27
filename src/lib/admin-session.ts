import 'server-only'
import { cookies } from 'next/headers'
import { verifyAdminSessionCookie } from './firebase-admin'

export const ADMIN_SESSION_COOKIE = '__session'
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 5

export async function getAdminSession() {
  const cookieStore = await cookies()
  const cookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  if (!cookie) return null
  return verifyAdminSessionCookie(cookie)
}
