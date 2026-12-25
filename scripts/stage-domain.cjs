// Copy only the public game files to the separate portfolio checkout.
// The domain's CNAME, other pages and scoped verification file stay untouched.
const fs = require('node:fs')
const path = require('node:path')
const { languages } = require('../i18n/translate.cjs')
const { outputDirectory } = require('../vercel.json')

const portfolio = path.resolve('.release-portfolio')
const target = path.join(portfolio, 'freefall')
if (fs.readFileSync(path.join(portfolio, 'CNAME'), 'utf8').trim() !== 'www.coshaman.com') {
  throw Error('Expected the www.coshaman.com portfolio checkout')
}
const source = name => path.join(outputDirectory, name)
const home = fs.readFileSync(source('index.html'), 'utf8')
if (!home.includes('rel="canonical" href="https://www.coshaman.com/freefall/"')) {
  throw Error('Rebuild with the production URL before publishing')
}
const assets = fs.readdirSync(source('assets')).filter(file => /^game-[A-Z0-9]+\.js$/.test(file))
if (assets.length !== 1) throw Error('Expected one game bundle')
const files = ['index.html', 'preview.jpg', 'patrol.jpg', 'language.js', 'sitemap.xml', 'assets/' + assets[0],
  ...languages.flatMap(code => [code + '/index.html', code + '/guide/index.html', code + '/police-chase/index.html'])]
for (const file of files) {
  const dest = path.join(target, file)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(source(file), dest)
}
console.log('Prepared ' + files.length + ' files in .release-portfolio/freefall. Review the portfolio diff before pushing.')
