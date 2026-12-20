// Local inspection only. Keep evidence out of the site and version control.
import { chromium } from 'playwright'
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { pages } from '../src/lib/pages.ts'
import { serve } from './server.mjs'

const output = realpathSync(process.argv[2])
const rel = relative(realpathSync('.'),output)
if (process.env.CI || isAbsolute(rel) || !rel.startsWith('../')) {
  throw new Error('Provide an existing, private directory outside this project')
}
const destination = join(output,'review-'+Date.now())
mkdirSync(destination,{mode:0o700})
const settings = [
  ['desktop',1440,960], ['phone',390,844], ['portrait',768,1024],
  ['landscape',1024,768], ['compact',320,740], ['large-text',390,844],
]
const report = []
const server = await serve()
let browser
try {
  browser = await chromium.launch({chromiumSandbox:true})
  for (const [name,width,height] of settings) {
    for (const [id,route] of Object.entries(pages)) {
      const primary = ['home','about','features','families'].includes(id)
      if (!primary && !['desktop','phone','compact','large-text'].includes(name)) continue
      const context = await browser.newContext({
        viewport:{width,height}, locale:'ja-JP', reducedMotion:'reduce', serviceWorkers:'block'
      })
      let blocked = 0
      const local = []
      await context.route('**/*', request => {
        const address = new URL(request.request().url())
        if (address.origin !== server.url) {
          blocked++
          return request.abort()
        }
        local.push(address.pathname)
        return request.continue()
      })
      const page = await context.newPage()
      const response = await page.goto(server.url + route.path,{waitUntil:'networkidle'})
      if (!response?.ok()) throw new Error('Page failed')
      if (name === 'large-text') await page.addStyleTag({content:'html{font-size:200% !important}'})
      const metrics = await page.evaluate(async () => {
        await document.fonts.ready
        const resources = [...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
        const transferred = resources.reduce((total,r)=>total+r.transferSize,0)
        const js = resources.filter(r=>r.initiatorType==='script').length
        const overflow = document.documentElement.scrollWidth > innerWidth
        const login = document.querySelector('header .login').getBoundingClientRect()
        const direct = login.width > 0 && login.left >= 0 && login.right <= innerWidth && login.bottom <= innerHeight
        const heading = document.querySelector('h1')
        const lines = heading.clientHeight / parseFloat(getComputedStyle(heading).lineHeight)
        for (const image of document.images) image.loading = 'eager'
        await Promise.all([...document.images].map(img=>img.decode()))
        return {transferred,js,overflow,direct,lines}
      })
      if (primary || metrics.overflow) {
        await page.screenshot({path:join(destination,name+'-'+id+'.png'),fullPage:true,animations:'disabled'})
      }
      const cookies = (await context.cookies()).length
      report.push({name,id,blocked,cookies,local,...metrics})
      await context.close()
    }
  }
} finally {
  writeFileSync(join(destination,'checks.json'), JSON.stringify({browser:browser?.version(),report},null,2))
  await browser?.close()
  await server.close()
}
if (report.some(r=>r.overflow || !r.direct || r.blocked || r.cookies || (r.id==='home' && Math.round(r.lines)!==2))) {
  throw new Error('Review layout and network results')
}
