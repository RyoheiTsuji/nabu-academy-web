import { pages } from './pages.ts'
import { escape } from './copy.ts'

export const origin = 'https://nabu-academy.com'
export const login = 'https://app.nabu-academy.com/'
const social = origin + '/assets/social/nabu-academy.jpg'
const alt = 'NabuAcademy　間違えたっていいんだよ。午後の机で英語を学ぶ生徒。'
const nav = ['about','features','families','news','contact'] as const
const logo = `<a class="logo" href="/"><img srcset="/resized/logo.webp 336w, /assets/brand/nabu-logo-horizontal.webp 908w" sizes="152px" width="908" height="309" src="/assets/brand/nabu-logo-horizontal.webp" alt="NabuAcademy トップへ"></a>`
const signIn = `<a class="login" href="${login}">ログイン<span aria-hidden="true">↗</span></a>`
export interface Meta { path: string; title: string; description: string; h1: string }

export function metadata(page: Meta) {
  const title = escape(page.title)
  const description = escape(page.description)
  const url = origin + page.path
  const error = page.path === '/404.html'
  const article = page.path.startsWith('/news/') && page.path !== '/news/'
  const schema = JSON.stringify({
    '@context':'https://schema.org', '@type':page.path==='/'?'WebSite':article?'Article':'WebPage',
    name:page.title, url, description:page.description, inLanguage:'ja', image:social
  }).replaceAll('<','\\u003c')
  return `<title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${url}">
    <link rel="icon" href="/favicon.ico">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:site_name" content="NabuAcademy">
    <meta property="og:type" content="${article?'article':'website'}">
    <meta property="og:locale" content="ja_JP">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${social}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:alt" content="${alt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${social}">
    <meta name="twitter:image:alt" content="${alt}">
    ${error?'<meta name="robots" content="noindex">':`<script type="application/ld+json">${schema}</script>`}`
}

export function header(page: Meta) {
  const links = nav.map(id => {
    const { path, h1 } = pages[id]
    const current = page.path===path ? ' aria-current="page"' :
      page.path.startsWith(path) ? ' aria-current="location"' : ''
    return `<a href="${path}"${current}>${h1}</a>`
  }).join('')
  const parent = page.path.startsWith('/news/') && page.path !== '/news/' ?
    '<a href="/news/">お知らせ</a> / ' : ''
  return `<a class="skip" href="#main">本文へ</a>
    <header><div class="wrap bar flex items-center justify-between">${logo}
      <nav class="wide" aria-label="メイン">${links}</nav>
      ${signIn}
      <details class="menu"><summary aria-label="メニュー"><span></span></summary>
        <nav aria-label="メイン">${links}</nav>
      </details>
    </div></header>
    ${page.path==='/'?'':`<nav class="wrap crumbs text-sm" aria-label="パンくず"><a href="/">ホーム</a> / ${parent}<span aria-current="page">${escape(page.h1)}</span></nav>`}`
}

export function footer(signature: string) {
  return `<footer><div class="wrap"><div class="foot">
    <div>${logo}<p>${escape(signature.trim())}</p></div>
    <nav aria-label="フッター">${nav.map(id=>`<a href="${pages[id].path}">${pages[id].h1}</a>`).join('')}
      <a href="/about/#schools">教育機関の方へ</a><a href="/about/#operator">運営者情報</a>
      <a href="/terms/">利用規約</a><a href="/privacy/">プライバシーポリシー</a>
    </nav></div><div class="end"><small>© Ray★Gun</small><a href="#top">ページの先頭へ ↑</a></div>
  </div></footer>`
}
