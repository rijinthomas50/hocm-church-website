import { afterEach, describe, expect, it, vi } from 'vitest'
import { authenticateAdmin, createAdminCredential, createSessionToken, getSessionUser } from './auth.js'
import { handleAdminLogin } from './handlers.js'
import { createVercelHandler } from './vercelAdapter.js'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('admin credential verification', () => {
  it('stores one salted password hash and checks the username and password', async () => {
    const credential = await createAdminCredential('Admin', 'A-long-passphrase-2026')
    vi.stubEnv('ADMIN_CREDENTIAL_JSON', JSON.stringify(credential))

    expect(credential.username).toBe('admin')
    expect(credential).not.toHaveProperty('password')
    expect(await authenticateAdmin('ADMIN', 'A-long-passphrase-2026')).toMatchObject({
      username: 'admin',
    })
    expect(await authenticateAdmin('admin', 'wrong-password')).toBeNull()
  })

  it('rejects existing sessions after the single admin credential changes', async () => {
    const credential = await createAdminCredential('admin', 'A-long-passphrase-2026')
    vi.stubEnv('ADMIN_CREDENTIAL_JSON', JSON.stringify(credential))
    vi.stubEnv('ADMIN_SESSION_SECRET', 'a-random-session-secret-with-more-than-32-bytes')
    const token = createSessionToken(credential)
    const request = { headers: new Headers({ cookie: `mbhc_admin_session=${token}` }) }

    expect(await getSessionUser(request)).toMatchObject({ username: 'admin' })
    vi.stubEnv('ADMIN_CREDENTIAL_JSON', JSON.stringify({ ...credential, version: 'f'.repeat(32) }))
    expect(await getSessionUser(request)).toBeNull()
  })

  it('creates an HttpOnly session cookie only for the matching username and password', async () => {
    const credential = await createAdminCredential('admin', 'A-long-passphrase-2026')
    vi.stubEnv('ADMIN_CREDENTIAL_JSON', JSON.stringify(credential))
    vi.stubEnv('ADMIN_SESSION_SECRET', 'a-random-session-secret-with-more-than-32-bytes')
    vi.stubEnv('ADMIN_COOKIE_SECURE', 'false')
    const context = { error: vi.fn() }

    const wrongPassword = await handleAdminLogin({
      json: async () => ({ username: credential.username, password: 'not-the-password' }),
    }, context)
    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.headers['Set-Cookie']).toBeUndefined()

    const correctPassword = await handleAdminLogin({
      json: async () => ({ username: credential.username, password: 'A-long-passphrase-2026' }),
    }, context)
    expect(correctPassword.status).toBe(200)
    expect(correctPassword.headers['Set-Cookie']).toContain('HttpOnly')
  })

  it('adapts a Vercel JSON request and returns its session cookie', async () => {
    const credential = await createAdminCredential('admin', 'A-long-passphrase-2026')
    vi.stubEnv('ADMIN_CREDENTIAL_JSON', JSON.stringify(credential))
    vi.stubEnv('ADMIN_SESSION_SECRET', 'a-random-session-secret-with-more-than-32-bytes')
    const response = {
      headers: {},
      setHeader(name, value) { this.headers[name] = value },
      end(body) { this.body = body },
    }

    await createVercelHandler('POST', handleAdminLogin)({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { username: credential.username, password: 'A-long-passphrase-2026' },
    }, response)

    expect(response.statusCode).toBe(200)
    expect(response.headers['Set-Cookie']).toContain('HttpOnly')
  })
})
