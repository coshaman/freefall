const rows = require('./labels.json')
const languages = ['ko', 'en', 'ja', 'es', 'pt', 'fr']

// Match complete UI phrases before short fragments such as units in the HUD.
// Game state and collision identifiers always stay in the source language.
function translator(code) {
  const column = languages.indexOf(code)
  if (column <= 0) return text => text
  const words = new Map(rows.map(row => [row[0], row[column]]))
  const pattern = new RegExp([...words.keys()].sort((a,b) => b.length-a.length)
    .map(key => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g')
  return text => {
    if (!text || !/[가-힣]/.test(text)) return text
    return words.get(text) ?? text.replace(pattern, match => words.get(match))
  }
}

const tr = translator(typeof document === 'undefined' ? 'ko' : document.documentElement?.lang)
module.exports = { tr, languages, translator }
