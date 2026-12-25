const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const config = require('../vercel.json')

function preview() {
  const root = path.join(__dirname, '..', config.outputDirectory)
  const files = new Map([['/', 'index.html'], ['/index.html', 'index.html']])
  for (const lang of require('../i18n/translate.cjs').languages) {
    files.set('/' + lang + '/', lang + '/index.html')
    files.set('/' + lang + '/police-chase/', lang + '/police-chase/index.html')
    files.set('/' + lang + '/guide/', lang + '/guide/index.html')
    files.set('/' + lang + '/index.html', lang + '/index.html')
  }
  for (const file of ['language.js', 'preview.jpg', 'patrol.jpg', 'sitemap.xml']) files.set('/' + file, file)
  for (const name of fs.readdirSync(path.join(root, 'assets'))) {
    if (/^game-[A-Z0-9]+\.js$/.test(name)) files.set('/assets/' + name, 'assets/' + name)
  }
  const common = config.headers.find(rule => rule.source === '/(.*)').headers
  const immutable = config.headers.find(rule => rule.source === '/assets/(.*)').headers
  return http.createServer((req, res) => {
    const file = files.get(req.url.split('?')[0])
    for (const { key, value } of common) res.setHeader(key, value)
    if (!file || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(file ? 405 : 404).end()
      return
    }
    const js = file.endsWith('.js')
    if (file.startsWith("assets/")) for (const { key, value } of immutable) res.setHeader(key, value)
    else res.setHeader('Cache-Control', 'no-cache')
    const type = js ? 'text/javascript' : file.endsWith('.xml') ? 'application/xml' : 'text/html'
    res.setHeader('Content-Type', file.endsWith('.jpg') ? 'image/jpeg' : type + '; charset=utf-8')
    fs.createReadStream(path.join(root, file)).on('error', () => res.destroy()).pipe(res)
  })
}
module.exports = preview
if (require.main === module) {
  const port = Number(process.env.PORT || 4173)
  preview().listen(port, '127.0.0.1', () => console.log('FREEFALL  http://127.0.0.1:' + port))
}
