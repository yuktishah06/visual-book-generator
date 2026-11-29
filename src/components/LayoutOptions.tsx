
import type { ContentBlock, Layout } from '../../shared/types'
import LayoutRenderer from './LayoutRenderer'

interface LayoutOptionsProps {
  content: ContentBlock[]
  layouts: Layout[]
  onSelect: (layout: Layout) => void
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
        Select the layout you want to use for this page.
      </p>

      <div className="layout-options-grid">
        {layouts.map((layout, index) => (
          <article className="layout-option" key={layout.id}>
            <div className="layout-option-header">
              <span>Option {index + 1}</span>
              <h3>{layout.name}</h3>
            </div>

            <LayoutRenderer
              content={content}
              layout={layout}
            />

            <p className="layout-reasoning">
              {layout.reasoning}
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={() => onSelect(layout)}
              aria-label={`Use option ${index + 1}: ${layout.name}`}
            >
              Use this layout
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
