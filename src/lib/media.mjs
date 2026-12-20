import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import sharp from 'sharp'
import subsetFont from 'subset-font'

const resolve = createRequire(import.meta.url).resolve
const packageDir = name => dirname(resolve(name+'/package.json'))

// Generate only from fixed public sources. News may include unpublished entries.
export async function prepareMedia() {
  const work = '.astro/media'
  await mkdir(work, {recursive:true})
  const read = name => readFile(name, 'utf8')
  const bodies = await Promise.all((await readdir('src/copy'))
    .filter(file => file.endsWith('.md')).map(file => read('src/copy/'+file)))
  const headings = bodies.join('\n').split('\n').filter(line => /^(## |\*\*|\d+\. \*\*)/.test(line))
  const labels = [await read('src/lib/pages.ts'),await read('src/lib/shell.ts'),await read('src/lib/sections.ts')]
  const letters = list => [...new Set(list.join('')+' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')].sort().join('')
  let css = ''
  let notices = 'Tailwind CSS\n'+await read(packageDir('tailwindcss')+'/LICENSE')
  for (const [name,weight,text] of [
    ['zen-old-mincho',700,letters([...headings,labels[0]])],
    ['noto-sans-jp',400,letters([...bodies,...labels])],
  ]) {
    const folder = packageDir('@fontsource/'+name)
    const file = await readFile(`${folder}/files/${name}-japanese-${weight}-normal.woff2`)
    const font = await subsetFont(file,text,{targetFormat:'woff2'})
    await writeFile(work+'/'+name+'.woff2',font)
    notices += `\n${name} (subset)\n${await read(folder+'/LICENSE')}\n`
    css += `@font-face{font-family:"${name}";font-weight:${weight};font-display:swap;src:url("./${name}.woff2") format("woff2")}\n`
  }
  await writeFile(work+'/fonts.css',css)
  await writeFile(work+'/licenses.txt',notices)

  for (const [name, source, width] of [
    ['logo','brand/nabu-logo-horizontal',336],
    ['study','art/study-detail',620],
    ['thinking','art/thinking-detail',720],
    ['tutor','art/tutor',1280],
  ]) {
    await sharp('public/assets/'+source+'.webp').resize({width})
      .webp({quality:name==='logo'?94:79}).toFile(work+'/'+name+'.webp')
  }
}
