import { handleContent } from '../server/content.js'
import { createVercelHandler } from '../server/vercelHandler.js'

export default createVercelHandler(handleContent)
