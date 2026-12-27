import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  handleAdminLogin,
  handleAdminLogout,
  handleAdminSession,
} from './auth.js'

beforeEach(() => {
  vi.stubEnv('ADMIN_USERNAME', 'admin')
  vi.stubEnv('ADMIN_PASSWORD', 'test-only-password')
  vi.stubEnv('ADMIN_SESSION_SECRET', 'a-test-secret-at-least-32-bytes-long')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('NODE_ENV', 'test')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('admin authentication handlers', () => {
  it('creates a cookie session for valid credentials and accepts it', () => {
    const login = handleAdminLogin({
      method: 'POST',
      body: { username: 'admin', password: 'test-only-password' },
      headers: {},
    })
    expect(login.status).toBe(200)
    expect(login.headers['Set-Cookie']).toContain('HttpOnly')
    expect(login.headers['Set-Cookie']).toContain('SameSite=Strict')

    const cookie = login.headers['Set-Cookie'].split(';')[0]
    const session = handleAdminSession({ method: 'GET', headers: { cookie } })
    expect(session.status).toBe(200)
    expect(session.body).toEqual({ authenticated: true, username: 'admin' })
  })

  it('rejects invalid credentials and clears the session on logout', () => {
    const login = handleAdminLogin({
      method: 'POST',
      body: { username: 'admin', password: 'incorrect' },
      headers: {},
    })
    expect(login.status).toBe(401)

    const logout = handleAdminLogout({ method: 'POST', headers: {} })
    expect(logout.status).toBe(200)
    expect(logout.headers['Set-Cookie']).toContain('Max-Age=0')
  })
})
