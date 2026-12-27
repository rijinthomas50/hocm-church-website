import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const PASSWORD_KEY_LENGTH = 64
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const CREDENTIAL_FILES = process.env.ADMIN_CREDENTIAL_FILE
  ? [resolve(process.env.ADMIN_CREDENTIAL_FILE)]
  : [resolve(process.cwd(), 'api/admin-credential.json'), resolve(process.cwd(), 'admin-credential.json')]
const SESSION_COOKIE = 'mbhc_admin_session'
const SESSION_TTL_SECONDS = 8 * 60 * 60

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.startsWith('replace-with-') || Buffer.byteLength(secret) < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 bytes.')
  }
  return secret
}

function parseCredential(value) {
  const credential = JSON.parse(value)
  if (
    !credential ||
    typeof credential.username !== 'string' ||
    typeof credential.salt !== 'string' ||
    typeof credential.passwordHash !== 'string' ||
    typeof credential.version !== 'string' ||
    !/^[a-zA-Z0-9._-]{3,64}$/.test(credential.username) ||
    !/^[a-f0-9]{32,}$/i.test(credential.salt) ||
    !/^[a-f0-9]{128}$/i.test(credential.passwordHash) ||
    !/^[a-f0-9]{24,}$/i.test(credential.version)
  ) {
    throw new Error('Admin credential configuration is invalid.')
  }
  return {
    username: credential.username.trim().toLowerCase(),
    salt: credential.salt,
    passwordHash: credential.passwordHash,
    version: credential.version,
  }
}

export async function loadAdminCredential() {
  const configuredCredential = process.env.ADMIN_CREDENTIAL_JSON
  if (configuredCredential) return parseCredential(configuredCredential)

  for (const credentialFile of CREDENTIAL_FILES) {
    try {
      return parseCredential(await readFile(credentialFile, 'utf8'))
    } catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error
    }
  }
  throw new Error('Admin credentials are not configured. Create api/admin-credential.json or set ADMIN_CREDENTIAL_JSON.')
}

export async function createAdminCredential(username, password) {
  const normalizedUsername = username.trim().toLowerCase()
  if (!/^[a-zA-Z0-9._-]{3,64}$/.test(normalizedUsername)) {
    throw new Error('Username must be 3–64 letters, numbers, dots, underscores, or hyphens.')
  }
  if (password.length < 12 || password.length > 256) {
    throw new Error('Admin passwords must be between 12 and 256 characters.')
  }
  const salt = randomBytes(16).toString('hex')
  const passwordHash = await scrypt(password, salt, PASSWORD_KEY_LENGTH, SCRYPT_OPTIONS)
  return {
    username: normalizedUsername,
    salt,
    passwordHash: Buffer.from(passwordHash).toString('hex'),
    version: randomBytes(16).toString('hex'),
  }
}

export async function authenticateAdmin(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string' || password.length > 256) return null
  const normalizedUsername = username.trim().toLowerCase()
  const credential = await loadAdminCredential()
  const usernameMatches = credential.username === normalizedUsername
  const salt = usernameMatches ? credential.salt : '00000000000000000000000000000000'
  const actualHash = Buffer.from(await scrypt(password, salt, PASSWORD_KEY_LENGTH, SCRYPT_OPTIONS))
  const expectedHash = Buffer.from(usernameMatches ? credential.passwordHash : '0'.repeat(PASSWORD_KEY_LENGTH * 2), 'hex')
  const passwordMatches = timingSafeEqual(actualHash, expectedHash)
  return usernameMatches && passwordMatches ? credential : null
}

function sign(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function createSessionToken(credential) {
  const payload = Buffer.from(JSON.stringify({
    username: credential.username,
    version: credential.version,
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
    typeof session.username !== 'string' ||
    typeof session.version !== 'string' ||
    typeof session.expiresAt !== 'number' ||
    session.expiresAt <= Math.floor(Date.now() / 1000)
  ) return null

  const credential = await loadAdminCredential()
  return credential.username === session.username && credential.version === session.version ? credential : null
}

export function sessionCookie(token, secure) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure ? '; Secure' : ''}`
}

export function clearedSessionCookie(secure) {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure ? '; Secure' : ''}`
}
