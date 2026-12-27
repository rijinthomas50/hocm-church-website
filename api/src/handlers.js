import {
  authenticateAdmin,
  clearedSessionCookie,
  createSessionToken,
  getSessionUser,
  sessionCookie,
} from './auth.js'

function jsonResponse(status, body, headers = {}) {
  return {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
    body: JSON.stringify(body),
  }
}

function secureCookies() {
  return process.env.ADMIN_COOKIE_SECURE !== 'false'
}

export async function handleAdminLogin(request, context) {
  let body
  try {
    body = await request.json()
  } catch {
    return jsonResponse(400, { error: 'Request must contain valid JSON.' })
  }
  if (!body || typeof body !== 'object' || typeof body.email !== 'string' || typeof body.password !== 'string') {
    return jsonResponse(400, { error: 'Email and password are required.' })
  }

  try {
    const user = await authenticateAdmin(body.email, body.password)
    if (!user) return jsonResponse(401, { error: 'Email or password is incorrect.' })
    const token = createSessionToken(user)
    return jsonResponse(200, { email: user.email }, {
      'Set-Cookie': sessionCookie(token, secureCookies()),
    })
  } catch (error) {
    context.error('Admin sign-in failed because server authentication is unavailable.', error)
    return jsonResponse(500, { error: 'Sign-in is temporarily unavailable.' })
  }
}

export async function handleAdminSession(request, context) {
  try {
    const user = await getSessionUser(request)
    return user
      ? jsonResponse(200, { email: user.email })
      : jsonResponse(401, { error: 'Not signed in.' })
  } catch (error) {
    context.error('Admin session check failed because server authentication is unavailable.', error)
    return jsonResponse(500, { error: 'Session check is temporarily unavailable.' })
  }
}

export function handleAdminLogout() {
  return {
    status: 303,
    headers: {
      Location: '/',
      'Cache-Control': 'no-store',
      'Set-Cookie': clearedSessionCookie(secureCookies()),
    },
  }
}
