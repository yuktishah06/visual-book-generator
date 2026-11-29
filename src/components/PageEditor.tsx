
import type { ContentBlock } from '../../shared/types'

interface PageEditorProps {
  pageNumber: number
  content: ContentBlock[]
  onContentChange: (content: ContentBlock[]) => void
}

export default function PageEditor({
  pageNumber,
  content,
  onContentChange,
}: PageEditorProps) {
  function addTextBlock() {
    onContentChange([
      ...content,
      {
        id: crypto.randomUUID(),
        type: 'text',
        text: '',
      },
    ])
  }

  function updateTextBlock(id: string, text: string) {
    onContentChange(
      content.map((block) =>
        block.id === id && block.type === 'text'
          ? { ...block, text }
          : block,
      ),
    )
  }

  function removeBlock(id: string) {
    onContentChange(
      content.filter((block) => block.id !== id),
    )
  }

  return (
    <section className="page-editor">
      <div className="editor-header">
        <h2>Page {pageNumber}</h2>
        <span className="content-count">
          {content.length} {content.length === 1 ? 'block' : 'blocks'}
        </span>
      </div>

      <p className="editor-description">
        Add the content you'd like to include on this page.
      </p>

      <div className="content-list">
        {content.length === 0 && (
          <div className="editor-empty">
            <p>No content added yet.</p>
            <p>Start by adding a text block.</p>
          </div>
        )}

        {content.map((block, index) => {
          if (block.type !== 'text') return null

          return (
            <div className="content-block" key={block.id}>
              <div className="block-header">
                <label htmlFor={`text-${block.id}`}>
                  Text {index + 1}
                </label>

                <button
                  type="button"
                  className="remove-button"
                  onClick={() => removeBlock(block.id)}
                  aria-label={`Remove text block ${index + 1}`}
                >
                  Remove
                </button>
              </div>

              <textarea
                id={`text-${block.id}`}
                value={block.text}
                onChange={(event) =>
                  updateTextBlock(block.id, event.target.value)
                }
                placeholder="Enter your text here..."
                rows={4}
              />
            </div>
          )
        })}
      </div>

      <button
        type="button"
        className="secondary-button"
        onClick={addTextBlock}
      >
        + Add text
      </button>
    </section>
  )
}
