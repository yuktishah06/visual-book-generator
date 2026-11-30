
import { useState } from 'react'
import { flushSync } from 'react-dom'
import type { Book } from '../../shared/types'
import BookPageFrame from './BookPageFrame'
import BookPrint from './BookPrint'
import './BookPreview.css'

interface BookPreviewProps {
  book: Book
  isFinished: boolean
  onBack: () => void
}

export default function BookPreview({
  book,
  isFinished,
  onBack,
}: BookPreviewProps) {
  const [pageIndex, setPageIndex] = useState(0)
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  async function handleExport() {
    const originalTitle = document.title

    flushSync(() => {
      setExportError('')
      setIsExporting(true)
    })

    try {
      const images = document.querySelectorAll<HTMLImageElement>(
        '.book-print img'
      )

      await Promise.all(
        Array.from(images, (image) => image.decode())
      )

      document.title = book.context.title.trim() || 'Visual Book'

      window.print()
    } catch {
      setExportError(
        'Could not prepare the PDF. Please try exporting again.',
      )
    } finally {
      document.title = originalTitle
      setIsExporting(false)
    }
  }

  const totalPages = book.pages.length
  const page = book.pages[pageIndex]

  if (!page) return null

  return (
    <section className="book-preview">
      <div className="preview-header">
        <span className="preview-eyebrow">Book preview</span>

        <h1>{book.context.title || 'Untitled book'}</h1>

        <p className="preview-meta">
          {isFinished ? 'Draft completed' : 'Draft in progress'}
          {' · '}
          {totalPages} {totalPages === 1 ? 'page' : 'pages'}
        </p>
      </div>

      <div className="preview-toolbar">
        <div className="preview-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={isExporting}
            onClick={onBack}
          >
            ← {isFinished ? 'Continue editing' : 'Back to editor'}
          </button>

          {isFinished && (
            <button
              type="button"
              className="primary-button"
              disabled={isExporting}
              onClick={handleExport}
            >
              {isExporting ? 'Preparing PDF...' : 'Export PDF'}
            </button>
          )}
        </div>

        {isFinished && (
          <p className="export-help">
            Turn off headers and footers when exporting.
          </p>
        )}
      </div>

      {exportError && (
        <p className="export-error" role="alert">
          {exportError}
        </p>
      )}

      <div className="preview-navigation">
        <button
          type="button"
          className="secondary-button"
          disabled={isExporting || pageIndex === 0}
          onClick={() => setPageIndex(pageIndex - 1)}
        >
          Previous
        </button>

        <div className="page-selector">
          <label htmlFor="preview-page">Page</label>

          <select
            id="preview-page"
            value={pageIndex}
            disabled={isExporting}
            onChange={(event) =>
              setPageIndex(Number(event.target.value))
            }
          >
            {book.pages.map((item, index) => (
              <option key={item.id} value={index}>
                {index + 1}
              </option>
            ))}
          </select>

          <span>of {totalPages}</span>
        </div>

        <button
          type="button"
          className="secondary-button"
          disabled={isExporting || pageIndex === totalPages - 1}
          onClick={() => setPageIndex(pageIndex + 1)}
        >
          Next
        </button>
      </div>

      <div className="preview-page">
        <BookPageFrame
          content={page.content}
          layout={page.selectedLayout}
          pageNumber={pageIndex + 1}
        />
      </div>

      {isExporting && <BookPrint book={book} />}
    </section>
  )
}
