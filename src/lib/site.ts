import { pages, type Page } from './pages.ts'
import { sections, prose, inline, escape } from './copy.ts'
import { art, band, demo, faq, heading, label, next, note, subjects } from './sections.ts'
import { origin } from './shell.ts'

export interface Article {
  id: string
  data: { title:string; description:string; category:string; published:boolean; date:string }
}

export function published<T extends Article>(entries:T[]) {
  const live = entries.filter(entry=>entry.data.published === true)
  if(live.some(entry=>!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id))) throw new Error('Invalid article path')
  return live.sort((a,b)=>b.data.date.localeCompare(a.data.date)||a.id.localeCompare(b.id))
}

export const articlePath = (article:Article) => `/news/${article.id}/`

export function sitemap(entries:Article[]) {
  const paths = Object.values(pages).filter(p=>p.path!=='/404.html').map(p=>p.path)
  const urls = [...paths,...published(entries).map(articlePath)]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(path=>`<url><loc>${origin}${path}</loc></url>`).join('\n')}
</urlset>`
}

function list(entries:Article[], empty:string) {
  return entries.length ? `<ul class="stories">${entries.map(entry=>
    `<li><a href="${articlePath(entry)}"><time>${escape(entry.data.date)}</time>
    <span>${escape(entry.data.category)}</span>${escape(entry.data.title)}</a></li>`).join('')}</ul>` : prose([empty])
}

type Copy = ReturnType<typeof sections>

function home({intro,parts}:Copy, entries:Article[]) {
  const [steps,areas,tap,review,records,story,family,news,vision] = parts
  const [primary, secondary] = intro[2].split('　').map(inline)
  const action = primary.replace('どんな学びができるの？',
    '<span class="compact">学び方を見る</span><span class="full">どんな学びができるの？</span>')
  return `<div class="hero"><div class="wrap"><div>
    <h1>間違えたって<br><span class="mark">いいんだよ</span>。</h1>
    ${prose([intro[0]])}<p>${inline(intro[1]).replace(/自宅で.+$/, '<span class="phrase">$&</span>')}</p><div class="actions">${action}${secondary}</div>
    </div></div>${art('study',true)}</div>` +
    band('steps',heading(steps)+prose(steps.body)) +
    band('ivory areas',heading(areas,'English')+subjects(areas.body[0])+prose(areas.body.slice(1))) +
    demo(tap,true) + note(review,true) +
    band('records split',`<div>${heading(records,'Learning records')}</div><div>${prose(records.body)}</div>`) +
    band('navy split',art('tutor-detail')+`<div>${heading(story,'Our story')}${prose(story.body)}</div>`) +
    band('ivory split family',`<div>${heading(family,'At home')}${prose(family.body)}</div>`+art('desk')) +
    band('split updates',`<div>${heading(news,'News')}</div><div>${list(entries.slice(0,3),news.body[0])}${prose(news.body.slice(1))}</div>`) +
    band('mint vision',label('Our vision')+`<h2>どこで学んでも、<wbr><span class="mark">学びはつながる</span>。</h2>`+prose(vision.body))
}

function about({parts}:Copy) {
  const [story,vision,schools,operator] = parts
  return `<div class="banner"><div class="wrap">${label('About us')}<h1>${pages.about.h1}</h1></div>${art('tutor',true)}</div>` +
    band('reader',heading(story,'Our story')+prose(story.body.slice(0,4))) +
    band('navy split',`<div>${label('Philosophy')}<h2>${inline(story.body[4])}</h2></div><div>${prose(story.body.slice(5))}</div>`) +
    band('ivory future',heading(vision,'Vision')+prose(vision.body)) +
    band('split info',`<div id="schools">${heading(schools)}${prose(schools.body)}</div>
      <div id="operator">${heading(operator)}${prose(operator.body.slice(0,-1))}</div>`) +
    next(operator.body.at(-1)!)
}

function features({parts}:Copy) {
  const [intro,grammar,reading,writing,listening,review,ai] = parts
  return band('sky split feature-head',`<div>${label('Features')}<h1>${pages.features.h1}</h1>
    ${heading(intro)}${prose(intro.body.slice(1))}</div>${subjects(intro.body[0])}`) +
    demo(grammar) +
    band('ivory trio',[reading,writing,listening].map((part,i)=>{
      const key = ['reading','writing','listening'][i]
      return `<div id="${key}">${heading(part,`0${i+2} / ${key}`)}${prose(part.body)}</div>`
    }).join('')) +
    note(review) + band('reader',heading(ai,'AI learning')+prose(ai.body.slice(0,-1))) +
    next(ai.body.at(-1)!)
}

function families({intro,parts}:Copy) {
  const [lead,routine,monitor,guide,questions] = parts
  return `<div class="banner"><div class="wrap">${label('For families')}<h1>${pages.families.h1}</h1>
    ${heading(lead)}${prose(lead.body)}</div>${art('thinking',true)}</div>
    <nav class="shortcuts wrap" aria-label="ページ内">${intro[0].split(' ／ ').map(inline).join('')}</nav>` +
    band('split routine',`<div>${heading(routine,'Daily routine')}${art('desk')}</div><div>${prose(routine.body)}</div>`,'routine') +
    band('ivory split monitor',`<div>${heading(monitor,'Home monitor')}${prose(monitor.body)}</div>
      <div>${heading(guide)}${prose(guide.body)}</div>`,'monitor') + faq(questions)
}

export function renderPage(id:Page, source:string, entries:Article[]) {
  const copy = sections(source)
  const live = published(entries)
  switch(id) {
    case 'home': return home(copy,live)
    case 'about': return about(copy)
    case 'features': return features(copy)
    case 'families': return families(copy)
  }
  const page = pages[id]
  const title = `<h1>${page.h1}</h1>`
  if(id==='news') return band('reader',title+prose(copy.intro.slice(0,1))+list(live,copy.intro[1]))
  if(id==='404') return band('ivory reader missing',label('404')+title+prose(copy.intro)+art('desk'))
  return band('reader article',title+prose(copy.intro)+copy.parts.map(s=>{
    const anchor = Object.entries(page.anchors).find(([,text])=>text===s.title)?.[0]
    return `<section${anchor?` id="${anchor}"`:''}>${heading(s)}${prose(s.body)}</section>`
  }).join(''))
}
