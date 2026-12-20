import { createServer } from 'node:http'
import { once } from 'node:events'
import { lstatSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'

const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.jpg':'image/jpeg',
  '.woff2':'font/woff2', '.ico':'image/x-icon', '.png':'image/png', '.xml':'application/xml', '.txt':'text/plain',
}

export async function serve() {
  const errorPage = 'dist/404.html'
  if (!lstatSync(errorPage).isFile()) throw new Error('Missing 404 page')
  const missing = readFileSync(errorPage)
  const server = createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1')
      const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname
      let file = 'dist'
      for (const segment of path.slice(1).split('/')) {
        if (!/^[\w-][\w.-]*$/.test(segment)) throw new Error()
        file = join(file,segment)
        if (lstatSync(file).isSymbolicLink()) throw new Error()
      }
      const type = types[extname(file)]
      if (!type || !lstatSync(file).isFile()) throw new Error()
      const data = readFileSync(file)
      res.writeHead(200, {'Content-Type':type,'Content-Length':data.length})
      res.end(data)
    } catch {
      res.writeHead(404, {'Content-Type':types['.html']}).end(missing)
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(resolve => server.close(resolve)),
  }
}
