import type { CodeBlockProps } from "../types/docs.types"

export default function CodeBlock({ filename, code }: CodeBlockProps) {
  return (
    <figure className="overflow-hidden rounded-xl border border-white/8 bg-side">
      <figcaption className="border-b border-white/8 bg-card px-4 py-2 font-mono text-[12.5px] text-text-hint">{filename}</figcaption>
      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-[1.7] text-text-secondary"><code>{code}</code></pre>
    </figure>
  )
}
