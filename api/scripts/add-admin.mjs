import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createAdminRecord } from '../src/auth.js'

const usersFile = fileURLToPath(new URL('../admin-users.json', import.meta.url))
const readline = createInterface({ input: stdin, output: stdout })

async function readHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command in an interactive terminal so the password can be entered without echo.')
  }
  stdout.write(prompt)
  stdin.setRawMode(true)
  stdin.resume()
  return new Promise((resolve, reject) => {
    let value = ''
    const onData = (chunk) => {
      const character = chunk.toString('utf8')
      if (character === '\u0003') {
        stdin.off('data', onData)
        stdin.setRawMode(false)
        reject(new Error('Cancelled.'))
      } else if (character === '\r' || character === '\n') {
        stdin.off('data', onData)
        stdin.setRawMode(false)
        stdout.write('\n')
        resolve(value)
      } else if (character === '\u007f' || character === '\b') {
        value = value.slice(0, -1)
      } else if (character >= ' ') {
        value += character
      }
    }
    stdin.on('data', onData)
  })
}

try {
  const email = (await readline.question('Admin email: ')).trim().toLowerCase()
  readline.close()
  const password = await readHidden('Admin password (hidden): ')
  const confirmation = await readHidden('Confirm password (hidden): ')
  if (password !== confirmation) throw new Error('Passwords do not match.')

  let users = []
  try {
    const existing = JSON.parse(await readFile(usersFile, 'utf8'))
    if (!Array.isArray(existing.users)) throw new Error('The admin user file has an invalid format.')
    users = existing.users
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error
  }

  const record = await createAdminRecord(email, password)
  const updatedUsers = users.filter((user) => user.email.toLowerCase() !== record.email)
  updatedUsers.push(record)
  await writeFile(usersFile, `${JSON.stringify({ users: updatedUsers }, null, 2)}\n`, { mode: 0o600 })
  stdout.write(`Saved hashed credentials for ${record.email} in the private admin user file.\n`)
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not add admin.')
  process.exitCode = 1
} finally {
  readline.close()
}
