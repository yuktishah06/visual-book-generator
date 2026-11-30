
import { useCallback, useState } from 'react'
import type { ContentBlock, Layout } from '../../shared/types'
import BookPageFrame from './BookPageFrame'

interface LayoutOptionsProps {
  content: ContentBlock[]
  layouts: Layout[]
  onSelect: (layout: Layout) => void
}

interface LayoutOptionProps {
  content: ContentBlock[]
  layout: Layout
  index: number
  onSelect: (layout: Layout) => void
}

function LayoutOption({
  content,
  layout,
  index,
  onSelect,
}: LayoutOptionProps) {
  const [fits, setFits] = useState<boolean | null>(null)

  const handleFitChange = useCallback((value: boolean) => {
    setFits(value)
  }, [])

  return (
    <article className="layout-option">
      <div className="layout-option-header">
        <span>Option {index + 1}</span>
        <h3>{layout.name}</h3>
      </div>

      <BookPageFrame
        content={content}
        layout={layout}
        onFitChange={handleFitChange}
      />

      <p className="layout-reasoning">
        {layout.reasoning}
      </p>

      {fits === false && (
        <p className="layout-overflow-warning" role="alert">
          This layout exceeds the available page space
          or could not be rendered completely. Try reducing
          the content or choosing another layout.
        </p>
      )}

      <button
        type="button"
        className="primary-button"
        disabled={fits !== true}
        onClick={() => onSelect(layout)}
        aria-label={`Use option ${index + 1}: ${layout.name}`}
      >
        {fits === null
          ? 'Checking layout...'
          : 'Use this layout'}
      </button>
    </article>
  )
}

export default function LayoutOptions({
  content,
  layouts,
  onSelect,
}: LayoutOptionsProps) {
  return (
    <section className="layout-options">
      <h2>Choose a layout</h2>

      <p className="layout-options-description">
        Select the layout you'd like to use for this page.
      </p>

      <div className="layout-options-grid">
        {layouts.map((layout, index) => (
          <LayoutOption
            key={layout.id}
            content={content}
            layout={layout}
            index={index}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  )
}
