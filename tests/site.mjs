import './content.mjs'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { pages } from '../src/lib/pages.ts'

function audit(cwd, fixture = false) {
  const check = spawnSync('python3', ['-B','tests/output.py', ...(fixture ? ['--fixture'] : [])], {
    cwd, timeout: 30_000, input: JSON.stringify(pages), stdio: ['pipe','inherit','inherit']
  })
  if (check.error || check.status !== 0) throw new Error('Output audit failed')
}

const digest = () => createHash('sha256').update(readFileSync('dist/sitemap.xml')).digest('hex')
audit('.')
const before = digest()

// A separate Astro project shares only the installed toolchain via its parent.
mkdirSync('.astro', {recursive:true})
const project = mkdtempSync('.astro/news-')
try {
  for (const path of ['src','public','astro.config.mjs','package.json','tsconfig.json','tests']) {
    cpSync(path,join(project,path),{recursive:true})
  }
  mkdirSync(join(project,'src/news'),{recursive:true})
  for (const [slug, visible] of [['example',true],['unlisted',false]]) {
    const title = visible ? 'Sample' : 'DraftOnlySample'
    writeFileSync(join(project,'src/news',slug+'.md'),`---
title: ${title}
description: Test description
category: Test
date: "2000-01-01"
published: ${visible}
---
${visible ? 'ExampleBody' : 'DraftOnlySample'}
`)
  }
  const build = spawnSync(process.execPath, [join(process.cwd(),'node_modules/astro/bin/astro.mjs'),'build'], {
    cwd:project, stdio:'pipe', timeout:120_000
  })
  if (build.error || build.status !== 0) throw new Error('Isolated article build failed')
  audit(project,true)
} finally {
  rmSync(project,{recursive:true,force:true})
}
if (digest() !== before) throw new Error('Live sitemap changed')
audit('.')
