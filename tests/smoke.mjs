import { chromium } from 'playwright'
import { pages } from '../src/lib/pages.ts'
import { login } from '../src/lib/shell.ts'
import { serve } from './server.mjs'

function verify(ok, reason) {
  if (!ok) throw new Error(reason)
}
const nav = ['/about/','/features/','/families/','/news/','/contact/']

async function inspect(page, route, narrow) {
  const result = await page.goto(server.url + route.path)
  verify(result?.ok(), 'response')
  verify(await page.title() === route.title, 'title')
  verify(await page.locator('h1').count() === 1, 'main heading')
  verify(await page.locator('main').isVisible(), 'content')
  if (route.path === '/') {
    verify(await page.locator('h1').innerText() === route.h1, 'two hero lines')
    verify(await page.locator('h1 .mark').textContent() === 'いいんだよ', 'hero marker')
  }
  const button = page.locator('header .login')
  verify(await button.isVisible() && await button.getAttribute('href') === login, 'direct login')
  verify(await page.locator('header .logo').getAttribute('href') === '/', 'logo')
  const menu = page.locator('.menu summary')
  verify(await menu.isVisible() === narrow, 'menu breakpoint')
  if (narrow) {
    await menu.focus()
    await page.keyboard.press('Enter')
    verify(await page.locator('.menu[open]').isVisible(), 'menu open')
    await page.keyboard.press('Tab')
    verify(await page.locator('.menu a:focus-visible').count() === 1, 'menu focus')
  }
  const links = page.locator(narrow ? '.menu nav a' : '.wide a')
  verify(await links.count() === nav.length, 'nav count')
  for (const [i,path] of nav.entries()) {
    const link = links.nth(i)
    verify(await link.isVisible() && await link.getAttribute('href') === path,'navigation')
    verify((await link.getAttribute('aria-current') === 'page') === (route.path === path),'current page')
  }
  if (narrow) {
    await menu.focus()
    await page.keyboard.press('Space')
    verify(!await links.first().isVisible(), 'menu close')
  }
  if (route.path === '/families/') {
    const questions = page.locator('.faq summary')
    verify(await questions.count() === 7, 'FAQ count')
    for (const summary of await questions.all()) {
      await summary.focus()
      const answer = summary.locator('..').locator('p').first()
      const initial = await answer.isVisible()
      await page.keyboard.press('Enter')
      verify(await answer.isVisible() !== initial, 'FAQ toggle')
      await page.keyboard.press('Space')
      verify(await answer.isVisible() === initial, 'FAQ restore')
    }
  }
  verify(await page.evaluate(async () => {
    await document.fonts.ready
    const faces = [...document.fonts]
    if (faces.length !== 2 || faces.some(face => face.status === 'error')) return false
    const images = [...document.images]
    for (const img of images) img.loading = 'eager'
    await Promise.all(images.map(img => img.decode()))
    const tablet = document.querySelector('.tablet img')
    if (tablet && Math.abs(tablet.clientWidth / tablet.clientHeight - .75) > .01) return false
    return images.every(img => img.hasAttribute('alt') && img.naturalWidth) &&
      document.documentElement.scrollWidth <= innerWidth &&
      !document.cookie && !document.querySelector('iframe,form,script:not([type="application/ld+json"])')
  }), 'images, layout or privacy')
}

const server = await serve()
let browser
try {
  const missing = await fetch(server.url+'/missing/')
  const page404 = await fetch(server.url+'/404.html')
  verify(missing.status === 404 && await missing.text() === await page404.text(), '404 response')
  const channel = process.env.PLAYWRIGHT_CHROMIUM_CHANNEL
  verify(channel === undefined || channel === 'chrome', 'unsupported Chromium channel')
  browser = await chromium.launch({chromiumSandbox:true, channel})
  verify(browser.browserType().name() === 'chromium', 'Chromium engine')
  for (const width of [320,390,1440]) {
    for (const javaScriptEnabled of [true,false]) {
      const context = await browser.newContext({
        viewport:{width,height:900}, javaScriptEnabled, reducedMotion:'reduce', serviceWorkers:'block'
      })
      let failed = false
      await context.route('**/*', route => {
        if (new URL(route.request().url()).origin === server.url) return route.continue()
        failed = true
        return route.abort()
      })
      const page = await context.newPage()
      page.setDefaultTimeout(5000)
      page.on('response', response => { if (response.status() >= 400) failed = true })
      page.on('pageerror', () => { failed = true })
      for (const route of Object.values(pages)) await inspect(page,route,width < 1153)
      verify(!failed && !(await context.cookies()).length,'network or cookies')
      await context.close()
    }
  }
  console.log('Chromium smoke checks passed', browser.version())
} finally {
  await browser?.close()
  await server.close()
}
