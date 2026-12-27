import { createVercelHandler } from '../../server/vercelAdapter.js'
import { handleAdminLogin } from '../../server/handlers.js'

export default createVercelHandler('POST', handleAdminLogin)
