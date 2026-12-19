// End-to-end check. Explicit --live opts into two billable API calls plus a cache read.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const live = process.argv.includes('--live')
const base = process.env.SITE_URL || 'https://23.95.192.150/'
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
  })
  const errors = []
  try {
    for (const width of [1360, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 970 }, reducedMotion: 'reduce' })
      page.on('pageerror', (e) => {
        errors.push(e.message)
        console.error(e.message)
      })
      page.on('response', (r) => {
        if (r.status() >= 400) console.log(r.status(), r.url())
      })
      page.setDefaultTimeout(10000)
      await page.goto(base + 'scout/', { waitUntil: 'networkidle', timeout: 30000 })
      const click = (s) => page.locator(s).first().click()
      await page.waitForSelector('.cite')
      await page.screenshot({ path: 'studio-' + width + '.png' })
      console.log(width, 'replay', await page.locator('#stats').innerText())
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      await click('.cite')
      await page.waitForSelector('.source.active')
      await click('[data-tab=trace]')
      assert.equal(await page.locator('.step').count(), 6)
      await click('[data-tab=eval]')
      await page.waitForSelector('#eval meter')
      await click('.switches [value=zh]')
      assert.equal(await page.locator('meter').first().getAttribute('value'), '0')
      await click('.switches [value=en]')
      assert.equal(await page.locator('meter').first().getAttribute('value'), '0.625')
      await click('.switches button')
      const dl = page.waitForEvent('download')
      await click('#download')
      assert.equal((await dl).suggestedFilename(), 'scout-report.md')
      await click('#lang')
      await page.waitForSelector('.cite')
      assert.equal(await page.locator('html').getAttribute('lang'), 'en')
      await click('#lang')
      await page.waitForSelector('.cite')
      if (live && width === 1360) {
        await page.locator('textarea').fill('如何评估检索增强生成中的引用准确性？请比较评测方法的局限。')
        await click('.action')
        await page.waitForFunction(
          () =>
            document.querySelector('#stamp').textContent.includes('完成') ||
            document.querySelector('#stamp').textContent.includes('缓存') ||
            document.querySelector('#stamp').textContent.includes('PAUSED'),
          null,
          { timeout: 123000 },
        )
        console.log(
          'Live',
          await page.locator('#stamp').innerText(),
          await page.locator('#stats').innerText(),
          await page.locator('#message').innerText(),
        )
        assert.ok(await page.locator('.cite').count())
        await click('.action')
        await page.waitForFunction(() => document.querySelector('#stamp').textContent.includes('缓存'))
        console.log('cache', await page.locator('.step').count())
      }
      await click('#relay')
      await page.waitForSelector('dialog textarea')
      assert.ok((await page.locator('dialog textarea').inputValue()).length > 100)
      await click(live && width === 1360 ? 'dialog .primary' : 'dialog .lab > button:not(.primary)')
      await page.waitForSelector('#out input', { timeout: 38000 })
      console.log('Relay', await page.locator('#out input').count())
      await click('#out button')
      assert.ok(await page.locator('#out input').first().isDisabled())
      await page.keyboard.press('Escape')
      await click('[href="#project-glyph"]')
      await page.waitForSelector('.pad')
      await click('.controls button:last-child')
      console.log('Glyph', await page.locator('#out').innerText())
      await page.locator('.pad').scrollIntoViewIfNeeded()
      const pad = await page.locator('.pad').boundingBox()
      await page.mouse.move(pad.x + 108, pad.y + 37)
      await page.mouse.down()
      await page.mouse.move(pad.x + 105, pad.y + 188, { steps: 14 })
      await page.mouse.up()
      await page.waitForSelector('dialog .results')
      await page.keyboard.press('Escape')
      await click('[href="#project-frame"]')
      await click('#baseline')
      console.log('Frame', await page.locator('dialog .results').innerText())
      await page.keyboard.press('Escape')
      await click('.row')
      await page.waitForSelector('dialog h3')
      await page.keyboard.press('Escape')
      await click('a[href="./rsi/"]')
      await page.waitForSelector('.steps button')
      assert.equal(await page.locator('.steps button').count(), 5)
      assert.equal(await page.locator('.cases button').count(), 24)
      assert.equal(await page.locator('.cases button.err').count(), 3)
      await click('[data-action=step][data-value="4"]')
      assert.ok((await page.locator('#edit').innerText()).includes('reversal'))
      await click('[data-action=mode][data-value=random]')
      await click('[data-action=split][data-value=transfer]')
      assert.equal(await page.locator('.cases button').count(), 8)
      await click('#lang')
      assert.equal(await page.locator('html').getAttribute('lang'), 'en')
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      await click('#lang')
      await click('.brand')
      await click('a[href="./inspection/"]')
      await click('button[data-i="2"]')
      assert.ok((await page.locator('#total').innerText()).includes('118'))
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      await page.close()
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()
