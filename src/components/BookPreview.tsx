
import { useState } from 'react'
import { flushSync } from 'react-dom'
import type { Book } from '../../shared/types'
import LayoutRenderer from './LayoutRenderer'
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

  async function handleExport() {
    const originalTitle = document.title

    flushSync(() => {
      setIsExporting(true)
    })

    try {
      const images = document.querySelectorAll<HTMLImageElement>(
        '.book-print img'
      )

      await Promise.allSettled(
        Array.from(images, (image) => image.decode())
      )

      document.title = book.context.title.trim() || 'Visual Book'

      window.print()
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
        <div>
          <h1>{book.context.title || 'Untitled book'}</h1>
          <p>
            {isFinished ? 'Book draft completed' : 'Book preview'}
            {' · '}
            {totalPages} {totalPages === 1 ? 'page' : 'pages'}
          </p>
        </div>

        <div className="preview-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={isExporting}
            onClick={onBack}
          >
            {isFinished ? 'Continue editing' : 'Back to editor'}
          </button>

          {isFinished && (
            <button
              type="button"
              className="primary-button"
              disabled={isExporting}
              onClick={handleExport}
            >
              {isExporting ? 'Preparing PDF' : 'Export as PDF'}
            </button>
          )}
        </div>
      </div>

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
        <LayoutRenderer
          content={page.content}
          layout={page.selectedLayout}
        />

        <p className="preview-page-number">
          {pageIndex + 1}
        </p>
      </div>

      {isExporting && <BookPrint book={book} />}
    </section>
  )
}
