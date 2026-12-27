import { afterEach, describe, expect, it, vi } from 'vitest'
import { authenticateAdmin, createAdminRecord, createSessionToken, getSessionUser } from './auth.js'
import { handleAdminLogin } from './handlers.js'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('admin credential verification', () => {
  it('stores a salted hash and validates the submitted email and password', async () => {
    const record = await createAdminRecord('ParishAdmin@example.org', 'A-long-passphrase-2026')
    vi.stubEnv('ADMIN_USERS_JSON', JSON.stringify({ users: [record] }))

    expect(record.email).toBe('parishadmin@example.org')
    expect(record).not.toHaveProperty('password')
    expect(await authenticateAdmin('PARISHADMIN@example.org', 'A-long-passphrase-2026')).toMatchObject({
      email: 'parishadmin@example.org',
    })
    expect(await authenticateAdmin('parishadmin@example.org', 'wrong-password')).toBeNull()
  })

  it('rejects sessions after the corresponding admin record is removed', async () => {
    const record = await createAdminRecord('admin@example.org', 'A-long-passphrase-2026')
    vi.stubEnv('ADMIN_USERS_JSON', JSON.stringify({ users: [record] }))
    vi.stubEnv('ADMIN_SESSION_SECRET', 'a-random-session-secret-with-more-than-32-bytes')
    const token = createSessionToken(record)
    const request = { headers: new Headers({ cookie: `mbhc_admin_session=${token}` }) }

    expect(await getSessionUser(request)).toMatchObject({ email: 'admin@example.org' })
    vi.stubEnv('ADMIN_USERS_JSON', JSON.stringify({ users: [] }))
    expect(await getSessionUser(request)).toBeNull()
  })

  it('creates an HttpOnly session cookie only for a matching email and password', async () => {
    const record = await createAdminRecord('admin@example.org', 'A-long-passphrase-2026')
    vi.stubEnv('ADMIN_USERS_JSON', JSON.stringify({ users: [record] }))
    vi.stubEnv('ADMIN_SESSION_SECRET', 'a-random-session-secret-with-more-than-32-bytes')
    vi.stubEnv('ADMIN_COOKIE_SECURE', 'false')
    const context = { error: vi.fn() }

    const wrongPassword = await handleAdminLogin({
      json: async () => ({ email: record.email, password: 'not-the-password' }),
    }, context)
    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.headers['Set-Cookie']).toBeUndefined()

    const correctPassword = await handleAdminLogin({
      json: async () => ({ email: record.email, password: 'A-long-passphrase-2026' }),
    }, context)
    expect(correctPassword.status).toBe(200)
    expect(correctPassword.headers['Set-Cookie']).toContain('HttpOnly')
  })
})
