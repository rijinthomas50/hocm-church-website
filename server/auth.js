import { createHmac, createHash, timingSafeEqual } from 'node:crypto'

const COOKIE_NAME = 'hocm_admin_session'
const SESSION_TTL_SECONDS = 8 * 60 * 60

export class AuthConfigurationError extends Error {}

function getAuthConfig() {
  const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: secret } = process.env
  if (!username || !password || !secret || Buffer.byteLength(secret) < 32) {
    throw new AuthConfigurationError('ADMIN_USERNAME, ADMIN_PASSWORD, and a 32-byte ADMIN_SESSION_SECRET are required.')
  }
  return { username, password, secret }
}

function constantTimeEqual(left, right) {
  const leftDigest = createHash('sha256').update(left).digest()
  const rightDigest = createHash('sha256').update(right).digest()
  return timingSafeEqual(leftDigest, rightDigest)
}

function sign(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

function makeSessionToken(username, secret) {
  const payload = Buffer.from(JSON.stringify({
    username,
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
  })).toString('base64url')
  return `${payload}.${sign(payload, secret)}`
}

function getCookie(headers = {}) {
  const cookieHeader = headers.cookie || headers.Cookie || ''
  for (const part of cookieHeader.split(';')) {
    const [name, ...valueParts] = part.trim().split('=')
    if (name === COOKIE_NAME) return valueParts.join('=')
  }
  return ''
}

function isValidSession(token, username, secret) {
  if (token.length > 2048) return false
  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra !== undefined) return false

  const expected = Buffer.from(sign(payload, secret), 'base64url')
  const received = Buffer.from(signature, 'base64url')
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return false

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return session.username === username && Number.isFinite(session.expiresAt) && session.expiresAt > Date.now()
  } catch (error) {
    if (error instanceof SyntaxError) return false
    throw error
  }
}

export function isAdminAuthenticated(request) {
  const config = getAuthConfig()
  const token = getCookie(request.headers)
  return Boolean(token && isValidSession(token, config.username, config.secret))
}

function cookieOptions() {
  const secure = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `Path=/; HttpOnly; SameSite=Strict${secure}`
}

function result(status, body, headers = {}) {
  return {
    status,
    body,
    headers: {
      'Cache-Control': 'no-store',
      ...headers,
    },
  }
}

export function handleAdminLogin(request) {
  if (request.method !== 'POST') return result(405, { error: 'Method not allowed.' }, { Allow: 'POST' })

  const body = typeof request.body === 'string' ? JSON.parse(request.body) : request.body
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      typeof body.username !== 'string' || typeof body.password !== 'string') {
    return result(400, { error: 'Username and password are required.' })
  }
  if (body.username.length > 128 || body.password.length > 1024) {
    return result(400, { error: 'Username or password is too long.' })
  }

  const config = getAuthConfig()
  const usernameMatches = constantTimeEqual(body.username, config.username)
  const passwordMatches = constantTimeEqual(body.password, config.password)
  const valid = usernameMatches && passwordMatches
  if (!valid) return result(401, { error: 'Username or password is incorrect.' })

  const token = makeSessionToken(config.username, config.secret)
  return result(200, { authenticated: true }, {
    'Set-Cookie': `${COOKIE_NAME}=${token}; ${cookieOptions()}; Max-Age=${SESSION_TTL_SECONDS}`,
  })
}

export function handleAdminSession(request) {
  if (request.method !== 'GET') return result(405, { error: 'Method not allowed.' }, { Allow: 'GET' })

  const config = getAuthConfig()
  if (!isAdminAuthenticated(request)) {
    return result(401, { authenticated: false })
  }
  return result(200, { authenticated: true, username: config.username })
}

export function handleAdminLogout(request) {
  if (request.method !== 'POST') return result(405, { error: 'Method not allowed.' }, { Allow: 'POST' })
  return result(200, { authenticated: false }, {
    'Set-Cookie': `${COOKIE_NAME}=; ${cookieOptions()}; Max-Age=0`,
  })
}
