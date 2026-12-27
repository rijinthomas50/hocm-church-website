import { createVercelHandler } from '../../server/vercelAdapter.js'
import { handleAdminLogout } from '../../server/handlers.js'

export default createVercelHandler('POST', handleAdminLogout)
