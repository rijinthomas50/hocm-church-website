import { AuthConfigurationError } from './auth.js'

export function createVercelHandler(action) {
  return function handler(request, response) {
    try {
      const result = action(request)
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
      throw error
    }
  }
}
