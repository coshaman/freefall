const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
const { gzipSync } = require('node:zlib')
const { outputDirectory } = require('./vercel.json')

const template = fs.readFileSync('shell.html', 'utf8')
const slot = '<script>/*GAME*/</script>'
if (template.split(slot).length !== 2) throw Error('Expected one game script in shell.html')
const license = fs.readFileSync('node_modules/three/LICENSE', 'utf8').trim().replace(/\r\n/g, '\n')
const { outputFiles: [bundle] } = esbuild.buildSync({
  entryPoints: { game: 'boot.js' },
  outdir: outputDirectory,
  entryNames: 'assets/[name]-[hash]',
  bundle: true,
  minify: true,
  target: 'es2022',
  legalComments: 'inline',
  banner: { js: '/*!\n' + license + '\n*/' },
  write: false
})
const script = path.basename(bundle.path)
const html = tag => template.replace(slot, () => tag)
if (!process.argv.includes('--offline')) {
  const assets = path.join(outputDirectory, 'assets')
  fs.mkdirSync(assets, { recursive: true })
  fs.writeFileSync(bundle.path, bundle.contents)
  const expected = require('./i18n/site.cjs')(outputDirectory, html('<script src="../assets/' + script + '" defer></script>'))
  // Prevent stale bundles or unrelated files from being published.
  for (const name of fs.readdirSync(assets)) {
    if (name === script) continue
    if (!/^game-[A-Z0-9]+\.js$/.test(name)) throw Error('Unexpected asset ' + name)
    fs.unlinkSync(path.join(assets, name))
  }
  if (fs.readdirSync(outputDirectory).some(name => !expected.includes(name))) {
    throw Error('Unexpected file in the deployment directory')
  }
  console.log('Built ' + script + ' (' + Math.ceil(gzipSync(bundle.contents).length / 1024) + ' KiB gzip)')
}
if (!process.argv.includes('--web')) {
  const inline = bundle.text.replace(/<\/script/gi, '<\\/script')
  fs.writeFileSync('Freefall.html', html('<script>' + inline + '</script>'))
  console.log('Built Freefall.html')
}
