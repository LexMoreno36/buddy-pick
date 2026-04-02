import { accessSync, constants, existsSync, realpathSync, statSync } from 'node:fs'
import { delimiter, extname, isAbsolute, join } from 'node:path'

function isExecutable(path: string): boolean {
  try {
    const stat = statSync(path)
    if (!stat.isFile()) return false

    if (process.platform === 'win32') return true

    accessSync(path, constants.X_OK)
    return true
  } catch {
    return false
  }
}

function resolveExistingPath(path: string): string | null {
  if (!existsSync(path) || !isExecutable(path)) return null

  try {
    return realpathSync(path)
  } catch {
    return path
  }
}

function getCandidates(command: string): string[] {
  if (process.platform !== 'win32') return [command]

  const ext = extname(command)
  const pathExt = (process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD')
    .split(';')
    .filter(Boolean)

  if (ext) return [command]

  return [command, ...pathExt.map((suffix) => `${command}${suffix.toLowerCase()}`), ...pathExt.map((suffix) => `${command}${suffix.toUpperCase()}`)]
}

export function resolveExecutable(command: string): string | null {
  const candidates = getCandidates(command)

  if (isAbsolute(command) || command.includes('/') || command.includes('\\')) {
    for (const candidate of candidates) {
      const resolved = resolveExistingPath(candidate)
      if (resolved) return resolved
    }
    return null
  }

  const pathValue = process.env.PATH || ''
  for (const dir of pathValue.split(delimiter)) {
    const normalizedDir = dir.trim().replace(/^"(.*)"$/, '$1')
    if (!normalizedDir) continue

    for (const candidate of candidates) {
      const resolved = resolveExistingPath(join(normalizedDir, candidate))
      if (resolved) return resolved
    }
  }

  return null
}
