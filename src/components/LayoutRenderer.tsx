
import type { CSSProperties } from 'react'
import type { ContentBlock, Layout } from '../../shared/types'
import './LayoutRenderer.css'

interface LayoutRendererProps {
  content: ContentBlock[]
  layout: Layout
}

export default function LayoutRenderer({
  content,
  layout,
}: LayoutRendererProps) {
  const contentById = new Map(
    content.map((block) => [block.id, block]),
  )

  const pageStyle = {
    gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
    '--accent-color': layout.style.accentColor,
  } as CSSProperties

  const placements = [...layout.placements].sort(
    (a, b) => a.row - b.row || a.column - b.column,
  )

  return (
    <div
      className={`layout-page typography-${layout.style.typography} spacing-${layout.style.spacing}`}
      style={pageStyle}
    >
      {placements.map((placement) => {
        const block = contentById.get(placement.contentId)

        if (!block) return null

        return (
          <div
            key={placement.contentId}
            className={`layout-block layout-${placement.variant}`}
            style={{
              gridColumn: `${placement.column} / span ${placement.columnSpan}`,
              gridRow: `${placement.row} / span ${placement.rowSpan}`,
            }}
          >
            {block.type === 'image' ? (
              <img src={block.src} alt={block.alt} />
            ) : (
              <p>{block.text}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
