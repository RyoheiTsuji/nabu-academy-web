import { readFileSync } from 'node:fs'
import { renderPage, published, sitemap } from '../src/lib/site.ts'
import { pages } from '../src/lib/pages.ts'
import { inline } from '../src/lib/copy.ts'

const check = (ok, message) => { if (!ok) throw new Error(message) }
const copy = id => readFileSync('src/copy/'+id+'.md','utf8')
const article = (n, visible) => ({
  id:'example-'+n, data:{
    published:visible, date:'2000-01-0'+n,
    category:'test', title:visible?'Sample '+n:'DraftOnlySample', description:'Sample',
  },
})
const fixtures = [article(1,true),article(3,true),article(2,true),article(5,false),article(4,true)]
check(published(fixtures).map(entry=>entry.id).join() === 'example-4,example-3,example-2,example-1','publication order')
const single = [article(1,true), article(2,false)]
for (const id of ['home','news']) {
  const empty = renderPage(id,copy(id),[article(1,false)])
  check(empty.includes('現在、お知らせはありません。') && !empty.includes('DraftOnlySample'),'empty news')
  const one = renderPage(id,copy(id),single)
  check(one.includes('/news/example-1/') && !one.includes('現在、お知らせはありません。') && !one.includes('DraftOnlySample'),'single news')
  const many = renderPage(id,copy(id),fixtures)
  check((many.match(/href="\/news\/example-/g) ?? []).length === (id==='home'?3:4),'news count')
}
check(sitemap(single).includes('/news/example-1/') && !sitemap(single).includes('/news/example-2/'),'published sitemap')
const compact = value => value.replace(/\s+/g,'')
for (const id of Object.keys(pages)) {
  const source = copy(id)
  const html = renderPage(id,source,[])
  const text = compact(html.replace(/<[^>]+>/g,''))
  check(!html.includes('undefined') && !text.includes('**'),'unresolved copy')
  for (const line of source.split(/\r?\n/)) {
    const plain = line.replace(/^(?:## |- |\d+\. )/,'').replaceAll('**','')
      .replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replaceAll('|','')
    if (!plain || plain.startsWith('---')) continue
    const fragments = line.startsWith('[') ? plain.split(' ／ ') : [plain]
    check(fragments.every(part=>text.includes(compact(part))),'missing text in '+id)
  }
}
check(inline('<test>') === '&lt;test&gt;','escape HTML')
let denied = false
try { inline('[test](//example.invalid/)') } catch { denied = true }
check(denied,'external destination')
console.log('Fixed copy and publication rules passed')
