'use client'
import { useEffect, useRef, useState } from 'react'

interface Props {
  code: string
}

export default function MermaidDiagram({ code }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!code || !ref.current) return

    const render = async () => {
      try {
        const mermaid = (await import('mermaid')).default
        mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          darkMode: true,
          themeVariables: {
            background: '#0d1520',
            primaryColor: '#1a2535',
            primaryTextColor: '#e2e8f0',
            primaryBorderColor: '#00d4ff',
            lineColor: '#00d4ff',
            secondaryColor: '#0d1520',
            tertiaryColor: '#0d1520',
            edgeLabelBackground: '#0d1520',
            nodeTextColor: '#e2e8f0',
          },
          mindmap: { padding: 20 },
        })

        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`
        const { svg } = await mermaid.render(id, code)
        if (ref.current) {
          ref.current.innerHTML = svg
        }
        setError(null)
      } catch (e: any) {
        console.error('Mermaid render error:', e)
        setError('Diagram rendering failed')
      }
    }

    render()
  }, [code])

  if (error) {
    return (
      <div className="rounded-lg p-4 text-center" style={{ background: 'rgba(255,71,87,0.05)', border: '1px solid rgba(255,71,87,0.2)' }}>
        <p className="text-xs text-red-400">{error}</p>
        <pre className="text-xs text-slate-600 mt-2 text-left overflow-auto max-h-32">{code}</pre>
      </div>
    )
  }

  return (
    <div
      ref={ref}
      className="w-full overflow-auto"
      style={{ minHeight: '200px' }}
    />
  )
}
