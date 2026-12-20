import { inline, prose, type Section } from './copy.ts'

const images = {
  study: [1672,941,'午後の窓辺で、タブレットを横にノートに向かう生徒。','study-detail',700,940],
  tutor: [2022,778,'家庭教師と生徒が同じノートを見ながら考えている。'],
  'tutor-detail': [790,778,'家庭教師と生徒が同じノートを見ながら考えている。','tutor-mobile-detail',919,778],
  thinking: [2017,780,'頬に手を添え、タブレットの前で考える生徒。','thinking-detail',980,780],
  desk: [768,1024,'木漏れ日の差す机に、ノートと鉛筆、ヘッドホン。']
} as const

export function art(key: keyof typeof images, eager=false) {
  const [width,height,alt,small,w,h] = images[key]
  const compact = key==='study' || key==='thinking'
  const phone = compact ? `<source media="(max-width: 30rem)" srcset="/resized/${key}.webp" width="${w}" height="${h}">` : ''
  const tablet = small ? `<source media="(max-width: 50rem)" srcset="/assets/art/${small}.webp" width="${w}" height="${h}">` : ''
  const tutor = key==='tutor' ? '<source media="(max-width: 70rem)" srcset="/resized/tutor.webp">' : ''
  return `<picture class="${key}">${phone}${tablet}${tutor}
    <img src="/assets/art/${key}.webp" width="${width}" height="${height}" alt="${alt}" ${eager?'fetchpriority="high"':'loading="lazy"'}></picture>`
}

export function screen(note=false) {
  const attrs = note ?
    'src="/assets/screens/note-answers.webp" width="1480" height="184" alt="MyNoteで誤答と正答を並べ、will と read の順番を比べる例。"' :
    'src="/assets/screens/grammar-public.webp" width="1536" height="2048" alt="「私は明日テニスをします。」の語順問題で I と will を選んだ画面。"'
  return `<figure class="${note?'answers':'tablet'}"><img ${attrs} loading="lazy">
    <figcaption>学習画面例（説明用の教材を使用。実際の表示は異なる場合があります）</figcaption></figure>`
}

export const label = (name:string) => `<span class="label" lang="en">${name}</span>`
export function heading(s:Section, name='') {
  // Keep short Japanese clauses together without changing their text.
  const title = s.title.split(/(?<=、| ｜ )/).map(part =>
    `<span class="phrase">${part}</span>`).join('')
  return `${name?label(name):''}<h2>${title}</h2>`
}
export const band = (style:string, content:string, id='') =>
  `<section class="${style}"${id?` id="${id}"`:''}><div class="wrap">${content}</div></section>`
export const next = (link:string) => band('mint next',inline(link))

export function subjects(source:string) {
  const icons = ['grammar','reading','writing','listening']
  const items = source.replace(/^- /,'').split(/\n- | ／ /)
  if (items.length !== icons.length) throw new Error('Expected four subjects')
  return `<ul class="subjects">${items.map((item,i)=>{
    const [link,desc] = item.split('　')
    const icon = `<img src="/assets/icons/${icons[i]}.svg" width="64" height="64" alt="">`
    return `<li>${inline(link).replace('>', '>'+icon)}${desc?`<p>${inline(desc)}</p>`:''}</li>`
  }).join('')}</ul>`
}

export function demo(s:Section, home=false) {
  return band('demo',`<div>${heading(s,home?'On screen':'01 / Grammar')}</div>
    ${screen()}<div>${prose(s.body)}</div>`, home?'':'grammar')
}

export function note(s:Section, home=false) {
  const before = home ? s.body.slice(0,1) : s.body.slice(0,2)
  const after = s.body.slice(home?2:4)
  const paper = home ? prose([s.body[1]]) : screen(true)+prose(s.body.slice(2,4))
  return band('sky note',`<div>${heading(s,'MyNote')}${prose(before)}</div>
    <div class="paper">${paper}</div><div>${prose(after)}</div>`,home?'':'mynote')
}

export function faq(s:Section) {
  const questions = s.body.slice(0,-2).join('\n\n').split(/\n\n(?=\*\*)/)
  if (questions.length!==7) throw new Error('Expected seven questions')
  const items = questions.map((item,i)=>{
    const [question,...answer] = item.split('\n\n')
    return `<details${i===0?' open':''}><summary>${inline(question)}</summary>${prose(answer)}</details>`
  })
  return band('faq split',`<div>${heading(s,'FAQ')}</div><div>${items.join('')}${prose(s.body.slice(-2,-1))}</div>`,'faq') +
    next(s.body.at(-1)!)
}
