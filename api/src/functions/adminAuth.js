import { app } from '@azure/functions'
import { handleAdminLogin, handleAdminLogout, handleAdminSession } from '../handlers.js'

app.http('adminLogin', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'admin/login',
  handler: handleAdminLogin,
})

app.http('adminSession', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'admin/session',
  handler: handleAdminSession,
})

app.http('adminLogout', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'admin/logout',
  handler: handleAdminLogout,
})
