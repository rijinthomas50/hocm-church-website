import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { handleAdminLogin, handleAdminLogout, handleAdminSession } from './handlers.js'

const settingsFile = fileURLToPath(new URL('../api/local.settings.json', import.meta.url))
const maxBodyBytes = 16 * 1024

try {
  const settings = JSON.parse(await readFile(settingsFile, 'utf8'))
  for (const [key, value] of Object.entries(settings.Values || {})) {
    if (typeof value === 'string' && !process.env[key]) process.env[key] = value
  }
} catch (error) {
  if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error
}

if (!process.env.ADMIN_SESSION_SECRET) {
  process.env.ADMIN_SESSION_SECRET = randomBytes(48).toString('base64url')
}
if (!process.env.ADMIN_COOKIE_SECURE) {
  process.env.ADMIN_COOKIE_SECURE = 'false'
}

async function readBody(request) {
  const chunks = []
  let length = 0
  for await (const chunk of request) {
    length += chunk.length
    if (length > maxBodyBytes) throw new RangeError('Request body is too large.')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

const handlers = new Map([
  ['POST /api/admin/login', handleAdminLogin],
  ['GET /api/admin/session', handleAdminSession],
  ['POST /api/admin/logout', handleAdminLogout],
])

const server = createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url || '/', 'http://127.0.0.1:7071')
    const handler = handlers.get(`${incoming.method} ${url.pathname}`)
    if (!handler) {
      outgoing.writeHead(404, { 'Content-Type': 'application/json' })
      outgoing.end(JSON.stringify({ error: 'Not found.' }))
      return
    }

    const headers = new Headers()
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (typeof value === 'string') headers.set(name, value)
    }
    const body = await readBody(incoming)
    const request = new Request(url, {
      method: incoming.method,
      headers,
      ...(body ? { body } : {}),
    })
    const response = await handler(request, { error: console.error })
    outgoing.writeHead(response.status, response.headers)
    outgoing.end(response.body)
  } catch (error) {
    const tooLarge = error instanceof RangeError
    outgoing.writeHead(tooLarge ? 413 : 500, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    outgoing.end(JSON.stringify({ error: tooLarge ? 'Request body is too large.' : 'Authentication API error.' }))
    if (!tooLarge) console.error('Local admin API request failed.', error)
  }
})

server.listen(7071, '127.0.0.1', () => {
  console.log('Local admin API listening on http://127.0.0.1:7071')
})
