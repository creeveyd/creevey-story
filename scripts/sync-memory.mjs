import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const defaultDirectory = '/home/ubuntu/memory/creev_d8bda6/files/family-history'
const output = fileURLToPath(new URL('../src/data/memoryUpdates.json', import.meta.url))

function parse(ext, raw, fallback) {
  if (ext === 'md') {
    const header = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
    if (!header || !/^publish:\s*true\s*$/m.test(header[1])) return null
    const content = raw.slice(header[0].length).trim()
    return { title: content.match(/^#\s+(.+)$/m)?.[1] || fallback, content }
  }
  if (ext === 'json') {
    const data = JSON.parse(raw)
    if (data?.publish !== true) return null
    if (typeof data.content !== 'string') throw new TypeError('Published JSON requires a text content field')
    return { title: typeof data.title === 'string' ? data.title : fallback, content: data.content.trim() }
  }
  const rows = raw.trim().split(/\r?\n/)
  if (rows[0] !== '# publish: true') return null
  return { title: fallback, content: rows.slice(1).join('\n').trim() }
}

async function findFiles(root, path = root) {
  let entries
  try {
    entries = await readdir(path, { withFileTypes: true })
  } catch (error) {
    if (path === root && error.code === 'ENOENT') return []
    throw error
  }
  const found = await Promise.all(entries.map(async entry => {
    const next = join(path, entry.name)
    if (entry.isDirectory()) return findFiles(root, next)
    if (entry.isFile() && /\.(md|json|csv)$/i.test(entry.name)) return [next]
    return []
  }))
  return found.flat()
}

export async function readApprovedUpdates(directory, warn = console.warn) {
  const files = await findFiles(directory)
  const updates = await Promise.all(files.map(async file => {
    const filename = relative(directory, file)
    const ext = filename.split('.').at(-1).toLowerCase()
    try {
      const [raw, info] = await Promise.all([readFile(file, 'utf8'), stat(file)])
      const note = parse(ext, raw, filename.replace(/\.[^.]+$/, ''))
      if (!note?.content) return null
      return { filename, timestamp: info.mtime.toISOString(), ...note }
    } catch {
      warn(`Skipped unreadable or invalid research note: ${filename}`)
      return null
    }
  }))
  return updates.filter(Boolean).sort((a, b) => b.timestamp.localeCompare(a.timestamp) || a.filename.localeCompare(b.filename))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const directory = resolve(process.env.FAMILY_HISTORY_MEMORY || defaultDirectory)
  const updates = await readApprovedUpdates(directory)
  await writeFile(output, JSON.stringify(updates, null, 2) + '\n')
  console.log(`Synced ${updates.length} publication-approved research updates.`)
}
