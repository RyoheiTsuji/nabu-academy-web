import { readFile } from 'node:fs/promises'
import type { APIRoute } from 'astro'

export function getStaticPaths() {
  return ['logo','study','thinking','tutor'].map(name => ({ params:{ name } }))
}

export const GET: APIRoute = async ({params}) => {
  const file = await readFile('.astro/media/'+params.name+'.webp')
  return new Response(new Uint8Array(file),{headers:{'Content-Type':'image/webp'}})
}
