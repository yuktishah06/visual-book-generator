import { useCallback, useState } from 'react'
import type { ContentBlock, Layout } from '../../shared/types'
import BookPageFrame from './BookPageFrame'
import type { FitStatus } from './BookPageFrame'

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

function LayoutOption({ content, layout, index, onSelect }: LayoutOptionProps) {
  const [fitStatus, setFitStatus] = useState<FitStatus | null>(null)

  const handleFitChange = useCallback((status: FitStatus) => {
    setFitStatus(status)
  }, [])

  return (
    <article className="layout-option">
      <div className="layout-option-header">
        <span>Option {index + 1}</span>
        <h3>{layout.name}</h3>
      </div>

      <p className="layout-reasoning">{layout.reasoning}</p>

      {fitStatus === 'overflow' && (
        <p className="layout-overflow-warning" role="alert">
          This layout doesn't fit on one page. Choose another option, remove
          some content, or click Generate layouts again.
        </p>
      )}

      {fitStatus === 'image-error' && (
        <p className="layout-overflow-warning" role="alert">
          An image couldn't be loaded. Try removing it and adding it again.
        </p>
      )}

      <button
        type="button"
        className="primary-button"
        disabled={fitStatus !== 'fits'}
        onClick={() => onSelect(layout)}
        aria-label={`Use option ${index + 1}: ${layout.name}`}
      >
        {fitStatus === null ? 'Checking layout...' : 'Use this layout'}
      </button>

      <BookPageFrame
        content={content}
        layout={layout}
        onFitChange={handleFitChange}
      />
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
