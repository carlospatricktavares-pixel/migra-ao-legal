import type { ReactNode } from 'react'

/** Renderizador simples e seguro: "## título", "- item" e parágrafos. Sem HTML bruto. */
export default function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let list: string[] = []
  let key = 0
  const flush = () => {
    if (list.length) {
      blocks.push(<ul key={key++}>{list.map((l, i) => <li key={i}>{l}</li>)}</ul>)
      list = []
    }
  }
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('- ')) { list.push(line.slice(2)); continue }
    flush()
    if (line.startsWith('## ')) blocks.push(<h3 key={key++}>{line.slice(3)}</h3>)
    else if (line) blocks.push(<p key={key++}>{line}</p>)
  }
  flush()
  return <div className="rich">{blocks}</div>
}
