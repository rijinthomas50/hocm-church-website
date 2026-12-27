import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createAdminCredential } from '../server/auth.js'

const credentialFile = fileURLToPath(new URL('../api/admin-credential.json', import.meta.url))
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
  const username = (await readline.question('Admin username [admin]: ')).trim() || 'admin'
  readline.close()
  const password = await readHidden('Admin password (hidden): ')
  const confirmation = await readHidden('Confirm password (hidden): ')
  if (password !== confirmation) throw new Error('Passwords do not match.')

  const credential = await createAdminCredential(username, password)
  await writeFile(credentialFile, `${JSON.stringify(credential, null, 2)}\n`, { mode: 0o600 })
  stdout.write(`Saved the single admin credential hash for ${credential.username}.\n`)
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not add admin.')
  process.exitCode = 1
} finally {
  readline.close()
}
