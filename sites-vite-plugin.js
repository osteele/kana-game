import { access, cp, mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

async function exists(path) {
  try {
    await access(path)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') {
      return false
    }
    throw error
  }
}

// Packages the static worker and Sites metadata after Vite compiles the app.
export function sites() {
  let root = process.cwd()

  return {
    name: 'sites',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    async closeBundle() {
      const hostingOutput = resolve(root, 'dist', '.openai')
      const serverOutput = resolve(root, 'dist', 'server')
      const hostingConfig = resolve(root, '.openai', 'hosting.json')
      const workerEntry = resolve(root, 'worker', 'index.js')

      await rm(hostingOutput, { recursive: true, force: true })
      await rm(serverOutput, { recursive: true, force: true })
      await mkdir(hostingOutput, { recursive: true })
      await mkdir(serverOutput, { recursive: true })

      if (await exists(hostingConfig)) {
        await cp(hostingConfig, resolve(hostingOutput, 'hosting.json'))
      }
      await cp(workerEntry, resolve(serverOutput, 'index.js'))
    },
  }
}
