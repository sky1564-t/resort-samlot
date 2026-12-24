import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { setTimeout as delay } from 'node:timers/promises'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const origin = 'http://127.0.0.1:3412'
const api = 'http://127.0.0.1:3413/api'
let scenario = 'empty'
let checks = 0
let mixed = false

// restrict test traffic to local catalog reads and non-persisting quotes
const proxy = createServer(async (req, res) => {
  const url = new URL(req.url, api)
  const path = url.pathname
  res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Content-Type', 'application/json')
  if (path === '/api/cms/restaurant/' && scenario.startsWith('menu-')) {
    res.statusCode = scenario === 'menu-error' ? 503 : 200
    return res.end('[]')
  }
  if (path === '/api/cms/offers/') {
    checks++
    res.statusCode = scenario === 'failure' ? 503 : 200
    return res.end(JSON.stringify(scenario === 'empty' ? [] : [{ id: 1, is_active: true, title: 'Unverified fixture' }]))
  }
  if (path === '/api/bookings/availability/' && scenario === 'review') {
    return res.end(JSON.stringify({ available: false, remaining_units: 0, inventory_status: 'unreconciled', message: 'Inventory is awaiting reconciliation.' }))
  }
  if (req.method !== 'GET' && !(req.method === 'POST' && path === '/api/bookings/quote/')) {
    res.writeHead(403).end()
    return
  }
  let body = ''
  for await (const chunk of req) body += chunk
  const response = await fetch('http://127.0.0.1:8000' + path + url.search, {
    method: req.method, body: body || undefined, headers: { 'Content-Type': 'application/json' }, redirect: 'error',
  })
  // overlay seasonal cases on the local sample menu without changing stored products
  if (scenario.startsWith('orchard-') && path === '/api/cms/restaurant/') {
    const data = await response.json()
    const states = ['in_season', 'coming_soon', 'out_of_season', 'in_season', null]
    const orchard = data.results.filter(item => item.category.startsWith('orchard_'))
    assert.ok(orchard.length >= states.length && orchard.every(item => item.name.startsWith('Demo ')))
    for (const [index, item] of orchard.slice(0, states.length).entries()) {
      item.availability = index === 0 ? 'Available' : 'Seasonal'
      item.is_orderable = index === 0
      if (scenario === 'orchard-after') item.season_status = states[index]
    }
    data.results = orchard.slice(0, states.length)
    return res.end(JSON.stringify(data))
  }
  if (body && response.ok) {
    const data = JSON.parse(body)
    if (data.lines?.length && data.food?.length) mixed = true
  }
  res.statusCode = response.status
  res.setHeader('Content-Type', response.headers.get('Content-Type') || 'application/json')
  res.end(Buffer.from(await response.arrayBuffer()))
})
await new Promise(resolve => proxy.listen(3413, '127.0.0.1', resolve))
const site = spawn(process.execPath, [process.env.NUXT_TEST_SERVER || '.output/server/index.mjs'], { env: {
  ...process.env, PORT: '3412', HOST: '127.0.0.1', NUXT_PUBLIC_API_BASE: api, NUXT_API_INTERNAL_BASE: api,
  NUXT_PUBLIC_LOCAL_MEDIA_ONLY: 'true', NUXT_PUBLIC_HOSTED_CATALOG: 'false', NUXT_CHECKOUT_ORIGIN: origin,
} })
let browser
try {
  await delay(1200)
  assert.equal(site.exitCode, null)
  browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage()
  page.setDefaultTimeout(8000)
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:') ? route.continue() : route.abort())
  if (process.env.SEASON_CAPTURE) {
    scenario = 'orchard-' + process.env.SEASON_CAPTURE
    await page.goto(origin + '/rooms#orchard')
    const orchard = page.locator('#orchard')
    await orchard.locator('article').first().waitFor()
    assert.equal(await orchard.locator('.buy:enabled').count(), 1)
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await orchard.scrollIntoViewIfNeeded()
      await delay(500)
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
      await page.addStyleTag({content:'header.site-nav { visibility: hidden !important }'})
      await orchard.screenshot({path:'docs/audits/samlot-hospitality-commerce/implementation/' + scenario + '-' + width + '.png'})
    }
    if (scenario === 'orchard-after') {
      for (const label of ['In season', 'Coming soon', 'Out of season', 'Temporarily unavailable', 'Seasonal']) {
        await orchard.locator('article .status').filter({ hasText: label }).first().waitFor()
      }
      assert.match(await orchard.locator('.status small').first().innerText(), /[\u1780-\u17ff]/u)
      await orchard.locator('article .photo').nth(1).click()
      await orchard.locator('dialog[open]').getByText(/Coming soon/).waitFor()
      assert.equal(await orchard.locator('dialog .buy:enabled').count(), 0)
      await page.keyboard.press('Escape')
    }
  }
  if (process.env.MENU_CAPTURE) {
    await page.goto(origin + '/rooms#full-menu')
    await page.locator('#full-menu article').first().waitFor()
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 860 })
      await page.locator('#full-menu').scrollIntoViewIfNeeded()
      await delay(450)
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
      await page.locator('#full-menu').screenshot({ path: 'docs/audits/samlot-hospitality-commerce/implementation/menu-' + process.env.MENU_CAPTURE + '-' + width + '.png' })
    }
  }
  for (scenario of ['menu-error', 'menu-empty']) {
    await page.goto(origin + '/rooms')
    for (const id of ['#full-menu', '#orchard']) {
      const section = page.locator(id)
      await section.getByText(scenario === 'menu-error' ? /Try again/ : /No items are listed/).first().waitFor()
      assert.equal(await section.locator('article').count(), 0)
    }
  }
  const key = 'samlot_diamond_cart_v1'
  for (scenario of ['empty', 'failure', 'review']) {
    const before = checks
    await page.goto(origin + '/rooms', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('#full-menu .menu-card')
    assert.ok(checks > before)
    assert.equal(await page.locator('#offers-list').count(), 0)
    assert.doesNotMatch(await page.locator('body').innerText(), /4\.9|25%|15%|20%|Save \$6|Unverified fixture|Relaxing stay and resort dining sets/)
    console.log(scenario, 'no public offers')
  }
  await page.locator('#orchard article').first().waitFor()
  // check the current local catalogue even when more sample products are added
  const menu = await (await fetch(api + '/cms/restaurant/')).json()
  const products = menu.results ?? menu
  const orchard = products.filter(item => ['orchard_harvest', 'orchard_retail'].includes(item.category))
  assert.equal(await page.locator('#orchard article').count(), orchard.length)
  assert.equal(await page.locator('#full-menu article').count(), products.length - orchard.length)
  assert.equal(await page.locator('#orchard .buy:enabled').count(), orchard.filter(item => item.is_orderable).length)
  for (const item of orchard.filter(item => !item.is_orderable)) {
    assert.equal(await page.locator('#orchard article').filter({ hasText: item.name.split(' (')[0] }).locator('.buy:enabled').count(), 0)
  }
  await page.waitForSelector('#accommodations a[href="/contact"]')
  const add = page.locator('button[aria-label^="Add one "]')
  assert.ok(await add.count())
  assert.equal(await add.evaluateAll(nodes => nodes.every(node => node.disabled)), true)
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 840 })
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
    console.log('width', width)
    if (process.env.MENU_CAPTURE === 'after' && width !== 320) {
      await page.locator('#orchard').scrollIntoViewIfNeeded()
      await delay(400)
      await page.locator('#orchard').screenshot({ path: 'docs/audits/samlot-hospitality-commerce/implementation/orchard-' + width + '.png' })
    }
    if (process.env.CAPTURE && [375,1440].includes(width)) {
      await page.locator('#accommodations').screenshot({path:'docs/audits/samlot-hospitality-commerce/implementation/availability-' + width + '.png'})
    }
  }
  scenario = 'empty'
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(() => !!document.querySelector('#__nuxt')?.__vue_app__)
  await page.locator('button[aria-label^="Add one "]:enabled').first().waitFor()
  await page.locator('#full-menu .buy:enabled').first().click()
  await page.locator('#full-menu .stepper').first().waitFor()
  await page.locator('button[aria-label^="Add one "]:enabled').first().click()
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k) || '[]').length === 2, key)
  const ids = await page.evaluate(k => {
    const saved = JSON.parse(localStorage.getItem(k))
    localStorage.setItem(k, JSON.stringify([...saved, { id:'offer-2', itemType:'food', quantity:1, price:1 }]))
    return saved.map(row => row.id)
  }, key)
  await page.goto(origin + '/cart', {waitUntil:'domcontentloaded'})
  await page.getByText(/Unsupported items were removed/).waitFor()
  await page.getByRole('button', {name:'Continue to checkout'}).locator('visible=true').first().waitFor()
  assert.deepEqual(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).map(row=>row.id), key), ids)
  assert.ok(mixed)
  console.log('valid room and dining preserved, local mixed quote accepted')
} finally {
  await browser?.close()
  site.kill()
  proxy.close()
}
