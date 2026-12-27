export function createVercelHandler(method, handler) {
  return async (request, response) => {
    if (request.method !== method) {
      response.setHeader('Allow', method)
      response.statusCode = 405
      response.end()
      return
    }

    const headers = new Headers()
    for (const [name, value] of Object.entries(request.headers)) {
      if (typeof value === 'string') headers.set(name, value)
      else if (Array.isArray(value)) headers.set(name, value.join('; '))
    }

    const adaptedRequest = {
      headers,
      json: async () => {
        if (typeof request.body === 'string') return JSON.parse(request.body)
        if (Buffer.isBuffer(request.body)) return JSON.parse(request.body.toString('utf8'))
        if (request.body !== undefined) return request.body
        throw new Error('Request body is missing.')
      },
    }

    try {
      const result = await handler(adaptedRequest, { error: console.error })
      for (const [name, value] of Object.entries(result.headers)) {
        response.setHeader(name, value)
      }
      response.statusCode = result.status
      response.end(result.body || '')
    } catch (error) {
      console.error('Vercel admin API request failed.', error)
      response.statusCode = 500
      response.setHeader('Content-Type', 'application/json; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      response.end(JSON.stringify({ error: 'Authentication API error.' }))
    }
  }
}
