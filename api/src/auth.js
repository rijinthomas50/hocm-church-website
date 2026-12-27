import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const scrypt = promisify(scryptCallback)
const PASSWORD_KEY_LENGTH = 64
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const USER_FILES = process.env.ADMIN_USERS_FILE
  ? [resolve(process.env.ADMIN_USERS_FILE)]
  : [resolve(process.cwd(), 'api/admin-users.json'), resolve(process.cwd(), 'admin-users.json')]
const SESSION_COOKIE = 'mbhc_admin_session'
const SESSION_TTL_SECONDS = 8 * 60 * 60

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.startsWith('replace-with-') || Buffer.byteLength(secret) < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 bytes.')
  }
  return secret
}

function parseUsers(value) {
  const parsed = JSON.parse(value)
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.users)) {
    throw new Error('Admin user configuration must contain a users array.')
  }
  return parsed.users.map((user) => {
    if (
      !user ||
      typeof user.email !== 'string' ||
      typeof user.salt !== 'string' ||
      typeof user.passwordHash !== 'string' ||
      typeof user.version !== 'string' ||
      !/^[a-f0-9]{32,}$/i.test(user.salt) ||
      !/^[a-f0-9]{128}$/i.test(user.passwordHash) ||
      !/^[a-f0-9]{24,}$/i.test(user.version)
    ) {
      throw new Error('An admin user record is invalid.')
    }
    return {
      email: user.email.trim().toLowerCase(),
      salt: user.salt,
      passwordHash: user.passwordHash,
      version: user.version,
    }
  })
}

export async function loadAdminUsers() {
  const configuredUsers = process.env.ADMIN_USERS_JSON
  if (configuredUsers) return parseUsers(configuredUsers)

  for (const userFile of USER_FILES) {
    try {
      return parseUsers(await readFile(userFile, 'utf8'))
    } catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error
    }
  }
  throw new Error('Admin users are not configured. Create api/admin-users.json or set ADMIN_USERS_JSON.')
}

export async function createAdminRecord(email, password) {
  const normalizedEmail = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address.')
  }
  if (password.length < 12 || password.length > 256) {
    throw new Error('Admin passwords must be between 12 and 256 characters.')
  }
  const salt = randomBytes(16).toString('hex')
  const passwordHash = await scrypt(password, salt, PASSWORD_KEY_LENGTH, SCRYPT_OPTIONS)
  return {
    email: normalizedEmail,
    salt,
    passwordHash: Buffer.from(passwordHash).toString('hex'),
    version: randomBytes(16).toString('hex'),
  }
}

export async function authenticateAdmin(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string' || password.length > 256) return null
  const normalizedEmail = email.trim().toLowerCase()
  const users = await loadAdminUsers()
  const user = users.find((entry) => entry.email === normalizedEmail)
  const salt = user?.salt || '00000000000000000000000000000000'
  const actualHash = Buffer.from(await scrypt(password, salt, PASSWORD_KEY_LENGTH, SCRYPT_OPTIONS))
  const expectedHash = Buffer.from(user?.passwordHash || '0'.repeat(PASSWORD_KEY_LENGTH * 2), 'hex')
  const valid = timingSafeEqual(actualHash, expectedHash)
  return user && valid ? user : null
}

function sign(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function createSessionToken(user) {
  const payload = Buffer.from(JSON.stringify({
    email: user.email,
    version: user.version,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  })).toString('base64url')
  return `${payload}.${sign(payload, sessionSecret())}`
}

function readCookie(request) {
  const header = request.headers.get('cookie') || ''
  const cookie = header.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`))
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : null
}

export async function getSessionUser(request) {
  const token = readCookie(request)
  if (!token) return null
  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra) return null

  const expectedSignature = Buffer.from(sign(payload, sessionSecret()))
  const receivedSignature = Buffer.from(signature)
  if (expectedSignature.length !== receivedSignature.length || !timingSafeEqual(expectedSignature, receivedSignature)) return null

  let session
  try {
    session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  } catch {
    return null
  }
  if (
    !session ||
    typeof session.email !== 'string' ||
    typeof session.version !== 'string' ||
    typeof session.expiresAt !== 'number' ||
    session.expiresAt <= Math.floor(Date.now() / 1000)
  ) return null

  const user = (await loadAdminUsers()).find((entry) => entry.email === session.email)
  return user && user.version === session.version ? user : null
}

export function sessionCookie(token, secure) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure ? '; Secure' : ''}`
}

export function clearedSessionCookie(secure) {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure ? '; Secure' : ''}`
}
