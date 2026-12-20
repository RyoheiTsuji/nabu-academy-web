import { hasArticles } from './lib/news.ts'
import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const copy = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/copy', retainBody: true }),
})

const news = defineCollection({
  loader: hasArticles ? glob({
    pattern: 'news/*.md', base: './src',
    generateId: ({ entry }) => entry.slice('news/'.length, -3),
  }) : async () => [],
  schema: z.object({
    title: z.string().min(1), description: z.string().min(1),
    date: z.iso.date(), category: z.string().min(1),
    published: z.boolean().default(false),
  }),
})

export const collections = { copy, news }
