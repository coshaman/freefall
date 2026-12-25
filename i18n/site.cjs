const fs = require('node:fs')
const path = require('node:path')
const pages = require('./pages.json')
const { languages, translator } = require('./translate.cjs')

const base = new URL(process.env.SITE_URL || 'https://coshaman.github.io/freefall/')
if (base.protocol !== 'https:' || base.search || base.hash) throw Error('Expected HTTPS SITE_URL without query or fragment')
if (!base.pathname.endsWith('/')) base.pathname += '/'
const url = (code = '') => new URL(code && code + '/', base).href
const escape = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const image = new URL('preview.jpg', base).href

function head(code) {
  const page = pages[code || 'en']
  const title = escape(code ? page.title : 'FREEFALL | 3D Parkour & Skydiving · Choose a language')
  const description = escape(page.description)
  const game = {
    '@context': 'https://schema.org', '@type': 'VideoGame', name: 'FREEFALL',
    description: page.description, url: url(code), image, inLanguage: code,
    gamePlatform: 'Web browser', applicationCategory: 'GameApplication',
    operatingSystem: 'Desktop browser with WebGL 2', playMode: 'https://schema.org/SinglePlayer',
    genre: ['Parkour', 'Skydiving', 'Action'], offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  }
  return `<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="#071c30">
<link rel="canonical" href="${url(code)}">
<link rel="alternate" hreflang="x-default" href="${url()}">
${languages.map(lang => `<link rel="alternate" hreflang="${lang}" href="${url(lang)}">`).join('\n')}
<meta property="og:title" content="${title}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="FREEFALL">
<meta property="og:url" content="${url(code)}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="${page.locale}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
${code ? '<script type="application/ld+json">' + JSON.stringify(game).replaceAll('<','\\u003c') + '</script>' : ''}
`
}

function links(code) {
  return languages.map(lang => `<a href="${code ? '..' : '.'}/${lang}/" hreflang="${lang}" lang="${lang}" data-language="${lang}"${lang === code ? ' aria-current="page"' : ''}>${pages[lang].name}</a>`).join('\n')
}

function localized(template, code) {
  const page = pages[code]
  const guide = `<details id="guide"><summary>${page.guide}</summary><article>
<h2>${page.subtitle}</h2>
${page.sections.map(([title, text]) => `<h3>${title}</h3><p>${text}</p>`).join('\n')}
<p>${page.note}</p></article></details>
<details id="language"><summary aria-label="Language · ${page.name}">◎ ${code.toUpperCase()} ▾</summary><nav>${links(code)}</nav></details>`
  return translator(code)(template.replace(/<title>[\s\S]*?(?=<link rel="icon")/, '<!--META-->'))
    .replace('lang="ko"', 'lang="' + code + '"')
    .replace('<!--META-->', () => head(code))
    .replace('</style>', () => fs.readFileSync('i18n/menu.css', 'utf8') + '</style><noscript><style>#startup{display:none}</style></noscript>')
    .replace('<span id="weatherNow">', () => guide + '<span id="weatherNow">')
    .replace('<p id="desc">', () => '<div id="subtitle">' + page.subtitle + '</div><p id="desc">')
    .replace('</main>', () => '<noscript>' + templateNotice(template, code) + '</noscript></main>')
}

function templateNotice(template, code) {
  return translator(code)(template.match(/<noscript>(.*?)<\/noscript>/)[1])
}

module.exports = function writeSite(dir, template) {
  const write = (name, text) => fs.writeFileSync(path.join(dir, name), text)
  write('index.html', `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${head()}
<style>
body{display:grid;place-content:center;min-height:100vh;margin:0;background:#071c30;color:white;font:18px/1.6 system-ui}
main{max-width:590px;padding:6vw}h1{font:italic 1000 clamp(40px,12vw,96px)/1 Arial;letter-spacing:-.08em;margin:0}
nav{display:flex;flex-wrap:wrap;gap:12px}a{background:#193950;color:white;padding:8px 18px;text-decoration:none;border-radius:8px}
a:hover,a:focus{background:#dcff41;color:#071c30}
</style><body><main><h1>FREEFALL</h1><p>${pages.en.description}</p>
<nav aria-label="Choose a language">${links()}</nav></main><script src="./language.js"></script></body></html>`)
  fs.copyFileSync('i18n/region.js', path.join(dir, 'language.js'))
  fs.copyFileSync('docs/rooftop.jpg', path.join(dir, 'preview.jpg'))
  for (const code of languages) {
    const folder = path.join(dir, code)
    fs.mkdirSync(folder, { recursive: true })
    write(code + '/index.html', localized(template, code))
    if (fs.readdirSync(folder).length !== 1) throw Error('Unexpected files in ' + folder)
  }
  const locations = ['', ...languages].map(code => '<url><loc>' + url(code) + '</loc></url>')
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + locations.join('\n') + '\n</urlset>\n')
  return ['assets','index.html','language.js','preview.jpg','sitemap.xml', ...languages]
}
