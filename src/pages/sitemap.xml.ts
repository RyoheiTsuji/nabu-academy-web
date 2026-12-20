import { hasArticles } from '../lib/news.ts'
import { getCollection } from 'astro:content'
import { sitemap } from '../lib/site.ts'
export async function GET() {
  return new Response(sitemap(hasArticles ? await getCollection('news') : []), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
