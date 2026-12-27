import { AuthConfigurationError } from './auth.js'
import { ContentConfigurationError, ContentStorageError } from './contentErrors.js'

export function createVercelHandler(action) {
  return async function handler(request, response) {
    try {
      const result = await action(request)
      response.setHeader('Cache-Control', 'no-store')
      for (const [name, value] of Object.entries(result.headers)) {
        response.setHeader(name, value)
      }
      return response.status(result.status).json(result.body)
    } catch (error) {
      if (error instanceof SyntaxError) {
        return response.status(400).json({ error: 'Request body must be valid JSON.' })
      }
      if (error instanceof AuthConfigurationError) {
        console.error('Admin authentication environment variables are missing or invalid.')
        return response.status(500).json({ error: 'Admin authentication is not configured.' })
      }
      if (error instanceof ContentConfigurationError) {
        console.error('DATABASE_URL is not configured for shared content.')
        return response.status(500).json({ error: 'Shared content storage is not configured.' })
      }
      if (error instanceof ContentStorageError) {
        return response.status(503).json({ error: 'Shared content storage is unavailable.' })
      }
      throw error
    }
  }
}
