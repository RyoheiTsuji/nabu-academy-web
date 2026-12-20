import { globSync } from 'node:fs'

// An empty news directory is a supported publication state.
export const hasArticles = globSync('src/news/*.md').length > 0
