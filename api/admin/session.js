import { createVercelHandler } from '../../server/vercelAdapter.js'
import { handleAdminSession } from '../../server/handlers.js'

export default createVercelHandler('GET', handleAdminSession)
