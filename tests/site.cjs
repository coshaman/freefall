const fs = require('node:fs')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { languages } = require('../i18n/translate.cjs')
const { outputDirectory } = require('../vercel.json')
const read = name => fs.readFileSync(outputDirectory + '/' + name, 'utf8')
const root = new URL(process.env.SITE_URL || 'https://www.coshaman.com/freefall/').href.replace(/\/?$/, '/')
const sitemap = read('sitemap.xml')
const titles = new Set(), descriptions = new Set()
for (const lang of ['', ...languages]) {
  const dir = lang && lang + '/'
  const page = read(dir + 'index.html')
  assert(page.includes('<link rel="canonical" href="' + root + dir + '">'))
  assert(sitemap.includes('<loc>' + root + dir + '</loc>'))
  for (const code of ['', ...languages]) {
    assert(page.includes(`<link rel="alternate" hreflang="${code || 'x-default'}" href="${root}${code && code + '/'}">`))
  }
  if (!lang) continue
  assert(page.includes('<html lang="' + lang + '">'))
  titles.add(page.match(/<title>(.+?)<\/title>/)[1])
  descriptions.add(page.match(/<meta name="description" content="(.+?)">/)[1])
  const data = JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
  assert.equal(data['@type'], 'VideoGame')
  assert.equal(data.inLanguage, lang)
  assert.equal(data.url, root + dir)
  assert(page.includes(data.image))
  assert(page.includes('href="./guide/"'))
  const guide = read(dir + 'guide/index.html')
  const guideURL = root + dir + 'guide/'
  assert(guide.includes('<link rel="canonical" href="' + guideURL + '">'))
  assert(sitemap.includes('<loc>' + guideURL + '</loc>'))
  assert(guide.includes('href="../"'))
  const chase = read(dir + 'police-chase/index.html')
  const chaseURL = root + dir + 'police-chase/'
  assert(chase.includes('<link rel="canonical" href="' + chaseURL + '">'))
  assert(sitemap.includes('<loc>' + chaseURL + '</loc>'))
  assert(guide.includes('href="../police-chase/"'))
  assert(page.includes('href="./police-chase/"'))
  assert(chase.includes('href="../#story"') && chase.includes('href="../#parkour"'))
  assert(chase.includes('href="../guide/"'))
  assert.equal(JSON.parse(chase.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]).url, chaseURL)
  for (const code of languages) {
    assert(chase.includes(`hreflang="${code}" href="${root}${code}/police-chase/"`))
  }
  assert.equal(guide.match(/<section>/g).length, 7)
  for (const code of languages) {
    assert(guide.includes(`hreflang="${code}" href="${root}${code}/guide/"`))
  }
  if (lang !== 'ko') assert.doesNotMatch(page.replaceAll('한국어', ''), /[가-힣]/)
}
assert.equal(titles.size, languages.length)
assert.equal(descriptions.size, languages.length)
for (const row of require('../i18n/labels.json')) {
  assert.equal(row.length, languages.length)
  assert(row.every(value => typeof value === 'string'))
}

function resolve(timeZone, locale, saved) {
  let path
  vm.runInNewContext(read('language.js'), {
    document: { querySelectorAll: () => languages.map(hreflang => ({ hreflang })) },
    location: { replace(url) { path = url }, search: '', hash: '' },
    navigator: { languages: [locale] },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone }) }) },
    localStorage: { getItem() { if (saved === undefined) throw Error('blocked'); return saved } }
  })
  return path
}
for (const [zone, code] of Object.entries({
  'Asia/Seoul': 'ko', 'Asia/Tokyo': 'ja', 'Europe/Paris': 'fr',
  'America/Mexico_City': 'es', 'America/Sao_Paulo': 'pt', UTC: 'en'
})) assert.equal(resolve(zone, 'en-US'), './' + code + '/')
assert.equal(resolve('UTC', 'fr-CA'), './fr/')
assert.equal(resolve('Asia/Seoul', 'ko', 'pt'), './pt/')
assert.equal(resolve('UTC', 'de', '../'), './en/')
console.log('Language routes, localized metadata, structured data and sitemap verified')
