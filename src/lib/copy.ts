// Fixed-page copy uses a limited Markdown vocabulary. Raw HTML is always text.
export function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export function inline(source: string) {
  return escape(source)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      if (!/^(?:\/(?!\/)[a-z/-]*(?:#[a-z-]+)?|#[a-z-]+|mailto:contact@nabu-academy\.com|https:\/\/app\.nabu-academy\.com\/)$/.test(href))
        throw new Error('Unsupported link')
      return `<a href="${href}">${label}</a>`
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/ {2}\n/g, '<br>')
    .replace(/(I (?:read will|will read) a book tonight\.|I will study tonight\.|I will play tennis tomorrow\.|tennis ／ will ／ tomorrow\. ／ I ／ play|Mika wanted[^<\n]+library\.)/g,
      '<span lang="en">$1</span>')
}

function block(source: string) {
  const lines = source.split('\n')
  if (source.startsWith('|')) {
    const cells = (line: string) => line.slice(1,-1).split('|').map(v => inline(v.trim()))
    const columns = cells(lines[0])
    const rows = lines.slice(2).map(line => {
      const [key, value] = cells(line)
      return `<tr><th scope="row">${key}</th><td>${value}</td></tr>`
    })
    return `<table><thead><tr>${columns.map(v => `<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
  }
  if (/^(?:- |1\. )/.test(source)) {
    const tag = source.startsWith('-') ? 'ul' : 'ol'
    const items = lines.map(line => `<li>${inline(line.replace(/^(?:-|\d+\.) /,''))}</li>`)
    return `<${tag}>${items.join('')}</${tag}>`
  }
  return `<p>${inline(source)}</p>`
}

export const prose = (blocks: string[]) => blocks.map(block).join('\n')

export function sections(source: string) {
  const [intro, ...parts] = ('\n'+source.replaceAll('\r\n','\n')).split('\n## ')
  const blocks = (s: string) => s.trim() ? s.trim().split(/\n\n+/) : []
  return {
    intro: blocks(intro),
    parts: parts.map(part => {
      const [title, ...rest] = part.split('\n')
      return { title: escape(title), body: blocks(rest.join('\n')) }
    })
  }
}

export type Section = ReturnType<typeof sections>['parts'][number]
