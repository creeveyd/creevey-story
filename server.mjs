import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { pipeline } from 'node:stream/promises'

const defaults = fileURLToPath(new URL('./dist', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
}

export function createAppServer(directory = defaults) {
  const dist = resolve(directory)
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    let pathname
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (pathname.includes('\0')) throw new URIError()
    } catch {
      res.writeHead(400).end()
      return
    }
    let file = resolve(dist, '.' + pathname)
    if (file !== dist && !file.startsWith(dist + sep)) {
      res.writeHead(404).end()
      return
    }
    try {
      let info = await stat(file).catch(() => null)
      if (!info?.isFile() && (pathname === '/' || (!extname(pathname) && req.headers.accept?.includes('text/html')))) {
        file = join(dist, 'index.html')
        info = await stat(file).catch(() => null)
      }
      if (!info?.isFile()) {
        res.writeHead(404).end()
        return
      }
      res.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Content-Length': info.size,
        'Cache-Control': file.startsWith(join(dist, 'assets') + sep) ? 'public, max-age=31536000, immutable' : 'no-cache',
      })
      if (req.method === 'HEAD') res.end()
      else await pipeline(createReadStream(file), res)
    } catch {
      if (!res.headersSent) res.writeHead(500).end()
      else res.destroy()
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 4173)
  createAppServer().listen(port, '0.0.0.0', () => console.log(`Creevey Story listening on port ${port}`))
}
