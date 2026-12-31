import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const allowed = new Set(['index.html', 'style.css', 'src/page.mjs', 'src/guide.mjs', 'src/search.mjs',
  'modules/routing.mjs', 'modules/privacy.mjs'])
const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript' }
const files = new Map()
for (const file of allowed) files.set('/' + file, await readFile(new URL('../dist/' + file, import.meta.url)))

const server = createServer((req, res) => {
  const path = req.url === '/' ? '/index.html' : req.url
  if (req.method !== 'GET' || !files.has(path)) return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': types[path.split('.').at(-1)] + '; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  }).end(files.get(path))
})
server.listen(0, '127.0.0.1', () => console.log('Open http://127.0.0.1:' + server.address().port))
