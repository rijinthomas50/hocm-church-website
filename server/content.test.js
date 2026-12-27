import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import defaultContent from '../shared/defaultContent.json' with { type: 'json' }

const database = vi.hoisted(() => ({ content: null }))

vi.mock('@neondatabase/serverless', () => ({
  neon: () => async (strings, ...values) => {
    const query = strings.join('')
    if (query.includes('CREATE TABLE')) return []
    if (query.includes('SELECT content')) return database.content ? [{ content: database.content }] : []
    if (query.includes('INSERT INTO')) {
      database.content = JSON.parse(values[0])
      return [{ content: database.content }]
    }
    throw new Error('Unexpected mocked SQL query.')
  },
}))

import { handleContent } from './content.js'
import { handleAdminLogin } from './auth.js'

beforeEach(() => {
  database.content = null
  vi.stubEnv('DATABASE_URL', 'postgres://test')
  vi.stubEnv('ADMIN_USERNAME', 'admin')
  vi.stubEnv('ADMIN_PASSWORD', 'test-only-password')
  vi.stubEnv('ADMIN_SESSION_SECRET', 'a-test-secret-at-least-32-bytes-long')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('NODE_ENV', 'test')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('shared content API', () => {
  it('returns default content until an admin initializes the database', async () => {
    const result = await handleContent({ method: 'GET', headers: {} })
    expect(result.status).toBe(200)
    expect(result.body).toEqual({ content: defaultContent, initialized: false })
  })

  it('requires an admin session to publish and makes saved content available publicly', async () => {
    const denied = await handleContent({ method: 'PUT', headers: {}, body: defaultContent })
    expect(denied.status).toBe(401)

    const login = handleAdminLogin({
      method: 'POST',
      headers: {},
      body: { username: 'admin', password: 'test-only-password' },
    })
    const cookie = login.headers['Set-Cookie'].split(';')[0]
    const changedContent = {
      ...defaultContent,
      events: [{ ...defaultContent.events[0], title: 'Updated Fellowship' }],
    }

    const saved = await handleContent({ method: 'PUT', headers: { cookie }, body: changedContent })
    const publicContent = await handleContent({ method: 'GET', headers: {} })

    expect(saved.status).toBe(200)
    expect(saved.body).toEqual({ content: changedContent, initialized: true })
    expect(publicContent.body).toEqual({ content: changedContent, initialized: true })
  })
})
