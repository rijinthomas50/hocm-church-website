import { neon } from '@neondatabase/serverless'
import defaultContent from '../shared/defaultContent.json' with { type: 'json' }
import { isAdminAuthenticated } from './auth.js'
import { ContentConfigurationError, ContentStorageError } from './contentErrors.js'

let databasePromise

async function getDatabase() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new ContentConfigurationError('DATABASE_URL is required for shared content.')
  }
  if (!databasePromise) {
    try {
      const sql = neon(connectionString)
      databasePromise = sql`
        CREATE TABLE IF NOT EXISTS church_site_content (
          id TEXT PRIMARY KEY CHECK (id = 'main'),
          content JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `.then(() => sql).catch((error) => {
        databasePromise = undefined
        console.error('Unable to initialize the shared content database.')
        throw new ContentStorageError('Shared content storage is unavailable.', { cause: error })
      })
    } catch (error) {
      databasePromise = undefined
      console.error('Unable to connect to the shared content database.')
      throw new ContentStorageError('Shared content storage is unavailable.', { cause: error })
    }
  }
  return databasePromise
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isChurchContent(value) {
  if (!isRecord(value)) return false
  const contact = value.contact
  const about = value.about
  return ['events', 'announcements', 'services', 'sermons', 'leaders'].every((key) => Array.isArray(value[key])) &&
    isRecord(contact) && ['address', 'phone', 'email', 'officeHours'].every((key) => typeof contact[key] === 'string') &&
    isRecord(about) && typeof about.mission === 'string'
}

function result(status, body, headers = {}) {
  return {
    status,
    body,
    headers: {
      'Cache-Control': 'no-store',
      ...headers,
    },
  }
}

export async function handleContent(request) {
  if (request.method === 'GET') {
    const sql = await getDatabase()
    const rows = await sql`SELECT content FROM church_site_content WHERE id = 'main'`
    const initialized = rows.length > 0
    return result(200, {
      content: initialized ? rows[0].content : defaultContent,
      initialized,
    })
  }

  if (request.method !== 'PUT') {
    return result(405, { error: 'Method not allowed.' }, { Allow: 'GET, PUT' })
  }
  if (!isAdminAuthenticated(request)) return result(401, { error: 'Admin session required.' })

  const content = typeof request.body === 'string' ? JSON.parse(request.body) : request.body
  if (!isChurchContent(content)) return result(400, { error: 'Content has an invalid shape.' })
  const serialized = JSON.stringify(content)
  if (Buffer.byteLength(serialized) > 1_000_000) {
    return result(413, { error: 'Content payload is too large.' })
  }

  const sql = await getDatabase()
  const rows = await sql`
    INSERT INTO church_site_content (id, content)
    VALUES ('main', ${serialized}::jsonb)
    ON CONFLICT (id) DO UPDATE
    SET content = EXCLUDED.content, updated_at = NOW()
    RETURNING content
  `
  return result(200, { content: rows[0].content, initialized: true })
}
