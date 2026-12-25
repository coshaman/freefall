import {tr} from './i18n/translate.cjs'

for(const link of document.querySelectorAll('[data-language]')){
  link.addEventListener('click', () => {
    try { localStorage.setItem('freefall.language', link.dataset.language) } catch {}
  })
}
for(const panel of document.querySelectorAll('#language,#guide')){
  document.addEventListener('click', event => {
    if(!panel.contains(event.target)) panel.open=false
  })
  panel.addEventListener('keydown', event => {
    if(event.key==='Escape'){panel.open=false;panel.querySelector('summary').focus()}
  })
}
// esbuild bundles this import into the same file for both delivery formats.
import('./game.js').catch(error => {
  const ui = document.getElementById('ui')
  if (ui.inert) return // Renderer supplied a more specific recovery message.
  console.error(error)
  ui.inert = true
  document.getElementById('startupText').textContent = tr('게임을 시작할 수 없습니다. 페이지를 다시 불러와 주세요.')
  document.querySelector('#startup a').hidden = false
})
