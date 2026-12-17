import Linkify from 'linkify-react'

const linkifyOptions = {
  target: '_blank' as const,
  rel: 'noopener noreferrer',
  nl2br: true,
  defaultProtocol: 'https' as const,
  validate: {
    url: () => true,
    email: () => true,
    hashtag: () => false,
    mention: () => false,
  },
}

/**
 * Plain-text blocks (split on blank lines) with URLs and emails turned into links.
 * Safe for user-authored descriptions — no raw HTML interpretation.
 */
export function LinkifiedParagraphs({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)

  return (
    <>
      {blocks.map((block, i) => (
        <p key={i} className="mb-4 last:mb-0 text-neutral-700 leading-relaxed">
          <Linkify options={linkifyOptions}>{block}</Linkify>
        </p>
      ))}
    </>
  )
}

/** One paragraph per line (e.g. packing lists) with link detection on each line. */
export function LinkifiedLines({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <>
      {lines.map((line, i) => (
        <p key={i} className="mb-1 last:mb-0 text-neutral-700 leading-relaxed">
          <Linkify options={linkifyOptions}>{line.length > 0 ? line : '\u00a0'}</Linkify>
        </p>
      ))}
    </>
  )
}
