import { createServer } from 'node:http'
import { AuthConfigurationError, handleAdminLogin, handleAdminLogout, handleAdminSession } from './auth.js'
import { ContentConfigurationError, ContentStorageError } from './contentErrors.js'
import { handleContent } from './content.js'

const routes = new Map([
  ['/api/admin/login', handleAdminLogin],
  ['/api/admin/session', handleAdminSession],
  ['/api/admin/logout', handleAdminLogout],
  ['/api/content', handleContent],
])

async function readBody(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  if (chunks.length === 0) return undefined
  return Buffer.concat(chunks).toString('utf8')
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', 'http://127.0.0.1')
  const action = routes.get(url.pathname)
  if (!action) {
    response.writeHead(404, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify({ error: 'Not found.' }))
    return
  }

  try {
    const body = request.method === 'POST' ? await readBody(request) : undefined
    const result = await action({ method: request.method, headers: request.headers, body })
    response.writeHead(result.status, {
      'Content-Type': 'application/json; charset=utf-8',
      ...result.headers,
    })
    response.end(JSON.stringify(result.body))
  } catch (error) {
    if (error instanceof SyntaxError) {
      response.writeHead(400, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ error: 'Request body must be valid JSON.' }))
      return
    }
    if (error instanceof AuthConfigurationError) {
      console.error('Admin authentication environment variables are missing or invalid.')
      response.writeHead(500, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ error: 'Admin authentication is not configured.' }))
      return
    }
    if (error instanceof ContentConfigurationError) {
      console.error('DATABASE_URL is not configured for shared content.')
      response.writeHead(500, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ error: 'Shared content storage is not configured.' }))
      return
    }
    if (error instanceof ContentStorageError) {
      response.writeHead(503, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ error: 'Shared content storage is unavailable.' }))
      return
    }
    console.error('Local admin API request failed.', error)
    response.writeHead(500, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify({ error: 'Internal server error.' }))
  }
})

server.listen(7071, '127.0.0.1', () => {
  console.log('Local admin API listening on http://127.0.0.1:7071')
})
