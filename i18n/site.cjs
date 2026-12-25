const fs = require('node:fs')
const path = require('node:path')
const guides = require('./guides.json')
const pages = require('./pages.json')
const { languages, translator } = require('./translate.cjs')

const base = new URL(process.env.SITE_URL || 'https://www.coshaman.com/freefall/')
if (base.protocol !== 'https:' || base.search || base.hash) throw Error('Expected HTTPS SITE_URL without query or fragment')
if (!base.pathname.endsWith('/')) base.pathname += '/'
const url = (code = '') => new URL(code && code + '/', base).href
const escape = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const image = new URL('preview.jpg', base).href

function head(code, guide = false) {
  const address = lang => guide ? url(lang || 'en') + 'guide/' : url(lang)
  const details = guide && guides[code]
  const page = pages[code || 'en']
  const title = escape(guide ? details.title + " | FREEFALL" : code ? page.title : 'FREEFALL | 3D Parkour & Skydiving · Choose a language')
  const description = escape(guide ? details.description : page.description)
  const game = {
    '@context': 'https://schema.org', '@type': 'VideoGame', name: 'FREEFALL',
    description: page.description, url: url(code), image, inLanguage: code,
    gamePlatform: 'Web browser', applicationCategory: 'GameApplication',
    operatingSystem: 'Desktop browser with WebGL 2', playMode: 'https://schema.org/SinglePlayer',
    screenshot: image, isAccessibleForFree: true,
    genre: ['Parkour', 'Skydiving', 'Action'], offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  }
  const schema = guide ? {
    '@context': 'https://schema.org', '@type': 'Article', headline: details.title,
    description: details.description, url: address(code), image, inLanguage: code,
    about: { '@type': 'VideoGame', name: 'FREEFALL', url: url(code) }
  } : game
  return `<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#071c30">
<link rel="canonical" href="${address(code)}">
<link rel="alternate" hreflang="x-default" href="${address()}">
${languages.map(lang => `<link rel="alternate" hreflang="${lang}" href="${address(lang)}">`).join('\n')}
<meta property="og:title" content="${title}">
<meta property="og:type" content="${guide ? 'article' : 'website'}">
<meta property="og:site_name" content="FREEFALL">
<meta property="og:url" content="${address(code)}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="${page.locale}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="720">
<meta property="og:image:alt" content="${escape(guides[code || 'en'].alt)}">
<meta name="twitter:card" content="summary_large_image">
${code ? '<script type="application/ld+json">' + JSON.stringify(schema).replaceAll('<','\\u003c') + '</script>' : ''}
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
<p>${page.note}</p><a href="./guide/" style="display:inline-block;color:#dcff41;margin-top:16px">${guides[code].title} ↗</a></article></details>
<details id="language"><summary aria-label="Language · ${page.name}">◎ ${code.toUpperCase()} ▾</summary><nav>${links(code)}</nav></details>`
  return translator(code)(template.replace(/<title>[\s\S]*?(?=<link rel="icon")/, '<!--META-->'))
    .replace('lang="ko"', 'lang="' + code + '"')
    .replace('<!--META-->', () => head(code))
    .replace('</style>', () => fs.readFileSync('i18n/menu.css', 'utf8') + '</style><noscript><style>#startup{display:none}</style></noscript>')
    .replace('</a></div>', () => '</a><a id="guideLink" href="./guide/">' + guides[code].title + '</a></div>')
    .replace('<span id="weatherNow">', () => guide + '<span id="weatherNow">')
    .replace('<p id="desc">', () => '<div id="subtitle">' + page.subtitle + '</div><p id="desc">')
    .replace('</main>', () => '<noscript>' + templateNotice(template, code) + ' <a href="./guide/">' + guides[code].title + '</a></noscript></main>')
}

function templateNotice(template, code) {
  return translator(code)(template.match(/<noscript>(.*?)<\/noscript>/)[1])
}

function guidePage(code) {
  const g = guides[code]
  const controls = ['WASD · C', 'Shift · F', 'E · W / S · Q', 'Q · WASD · Space', 'Q · Z', 'B / E', 'V · P · M']
  if (g.rows.length !== controls.length) throw Error('Missing controls for ' + code)
  return `<!doctype html>
<html lang="${code}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${head(code, true)}
<style>
*{box-sizing:border-box}body{margin:0;background:#071727;color:#eff6fa;font:17px/1.65 system-ui,sans-serif}
main,header,footer{margin:auto;width:min(92%,860px)}header,footer{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:26px 0}
a{color:#dfff69;text-underline-offset:.2em}.play{color:#071727;background:#dcff41;padding:10px 18px;border-radius:8px;font-weight:bold;text-decoration:none}
strong{font:italic 1000 28px Arial;letter-spacing:-.06em}h1{font-size:clamp(29px,5vw,48px);line-height:1.23;letter-spacing:-.035em;margin:.6em 0}
img{display:block;width:100%;height:auto;border-radius:12px;margin:24px 0}
nav{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:15px}nav a{color:#c6d7e3}nav [aria-current]{color:#dcff41}
section{display:grid;grid-template-columns:185px 1fr;align-items:baseline;gap:20px;border-top:1px solid #314354;padding:22px 0}
h2{font:700 17px/1.5 system-ui;color:#dcff41;margin:0}p{margin:0;color:#d2e0ec}
@media(max-width:660px){section{grid-template-columns:1fr;gap:8px}body{font-size:16px}}
</style><body>
<header><strong>FREEFALL</strong><a class="play" href="../">${g.play} ↗</a></header>
<main><nav>${languages.map(lang => `<a href="../../${lang}/guide/" lang="${lang}" hreflang="${lang}"${code===lang?' aria-current="page"':''}>${pages[lang].name}</a>`).join('')}</nav>
<h1>${g.title}</h1><p>${g.description}</p>
<img src="../../preview.jpg" width="1280" height="720" alt="${escape(g.alt)}">
${g.rows.map((row,i) => `<section><h2>${controls[i]}</h2><p>${row}</p></section>`).join('\n')}
</main><footer><a href="../">FREEFALL · ${pages[code].subtitle}</a><a class="play" href="../">${g.play} ↗</a></footer></body></html>`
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
    const guide = path.join(folder, 'guide')
    fs.mkdirSync(guide, { recursive: true })
    write(code + '/guide/index.html', guidePage(code))
    if (fs.readdirSync(folder).length !== 2 || fs.readdirSync(guide).length !== 1) throw Error('Unexpected files in ' + folder)
  }
  const locations = [url(), ...languages.flatMap(lang => [url(lang), url(lang) + 'guide/'])]
    .map(href => '<url><loc>' + href + '</loc></url>')
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + locations.join('\n') + '\n</urlset>\n')
  return ['assets','index.html','language.js','preview.jpg','sitemap.xml', ...languages]
}
