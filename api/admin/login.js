import { handleAdminLogin } from '../../server/auth.js'
import { createVercelHandler } from '../../server/vercelHandler.js'

export default createVercelHandler(handleAdminLogin)
