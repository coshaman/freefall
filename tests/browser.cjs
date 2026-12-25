const { chromium } = require('playwright')
const { once } = require('node:events')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const assert = require('node:assert/strict')
const preview = require('../scripts/preview.cjs')

async function verify() {
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
    args: process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []
  })
  const server = preview().listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port
    const page = await browser.newPage({ locale: 'en-US', timezoneId: 'Asia/Seoul', viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('requestfailed', request => errors.push(request.url()))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.location().url + ' ' + message.text())
    })
    const ready = async url => {
      await page.goto(url, {waitUntil: 'commit'})
      await page.locator('#startup[hidden]').waitFor({ state: 'attached' })
      await page.locator('#start').waitFor()
    }
    await ready(base)
    const response = await page.request.get(page.url())
    assert.equal(page.url(), base + '/ko/')
    assert.equal(response.status(), 200)
    assert.match(response.headers()['content-security-policy'], /script-src 'self'/)
    const url = new URL(await page.locator('script[src]').getAttribute('src'), page.url()).pathname
    assert.match(url, /^\/assets\/game-[A-Z0-9]+\.js$/)
    const bundle = await page.request.get(base + url)
    assert.equal(bundle.status(), 200)
    assert.match(bundle.headers()['cache-control'], /immutable/)
    assert.match(await bundle.text(), /three\.js authors/)
    for (const name of ['.git/config', '.env', 'game.js', 'package.json', 'Freefall.html']) {
      assert.equal((await page.request.get(base + '/' + name)).status(), 404)
    }
    assert.equal(await page.locator('#heading').innerText(), 'TRAINING')
    await page.click('#start')
    await page.locator('body.live #help').filter({ hasText: 'WASD' }).waitFor()
    await page.keyboard.down('w')
    await page.locator('#help').filter({ hasText: 'Shift' }).waitFor()
    await page.keyboard.up('w')
    await page.keyboard.press('p')
    await page.click('#home')
    await page.evaluate(() => localStorage.setItem('freefall.training.completed', 'yes'))
    await ready(base)
    assert.equal(await page.locator('#heading').innerText(), 'LOCKDOWN')
    await page.click('#start')
    await page.locator('#mission').filter({ hasText: '1 / 21' }).waitFor()
    await page.keyboard.press('p')
    await page.click('#home')
    for (const index of [2, 1, 0]) {
      await page.locator('#choices button').nth(index).click()
      await page.click('#start')
      await page.locator('body.live #stats').filter({ hasText: 'km/h' }).waitFor()
      await page.keyboard.press('p')
      await page.click('#home')
    }
    console.log('Web modes verified')
    await page.click('#language summary')
    await Promise.all([page.waitForURL(base + '/en/'), page.click('a[data-language="en"]')])
    await page.waitForSelector('#start')
    await page.click('#guide summary')
    assert.match(await page.locator('#guide article').innerText(), /glass roof/)
    await ready(base + '/?origin=test#game')
    assert.equal(page.url(), base + '/en/?origin=test#game')
    await ready(base + '/ja/')
    assert.equal(page.url(), base + '/ja/')
    assert.match(await page.locator('#choices').innerText(), /[ァ-ヶ]/)
    await page.goto(base + '/ko/police-chase/')
    await page.click('a[href="../#parkour"]')
    await page.waitForSelector('#startup[hidden]', {state:'attached'})
    assert.equal(await page.locator('#choices button').nth(2).getAttribute('class'), 'selected')
    await page.goto(base + '/ko/police-chase/')
    await page.click('a[href="../#story"]')
    await page.waitForSelector('#startup[hidden]', {state:'attached'})
    assert.equal(await page.locator('#heading').innerText(), 'LOCKDOWN')
    console.log('Regional selection, language switch, preference and deep links verified')
    await ready(pathToFileURL(path.resolve('Freefall.html')).href)
    assert.equal(await page.locator('script[src]').count(), 0)
    assert.deepEqual(errors, [])
    const unsupported = await browser.newPage()
    await unsupported.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args)
      }
    })
    await unsupported.goto(base + '/ko/')
    await unsupported.locator('#startupText').filter({ hasText: 'WebGL 2' }).waitFor()
    assert(await unsupported.locator('#startup a[href=""]').isVisible())
    await unsupported.click('#guideLink')
    await unsupported.waitForURL(base + '/ko/guide/')
    assert.equal(await unsupported.locator('section').count(), 7)
    assert.equal(await unsupported.locator('script[src]').count(), 0)
    console.log('Web build, five modes, local storage, offline file and WebGL fallback passed')
  } finally {
    server.close()
    await browser.close()
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1 })
