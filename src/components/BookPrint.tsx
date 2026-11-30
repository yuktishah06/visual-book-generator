
import type { Book } from '../../shared/types'
import LayoutRenderer from './LayoutRenderer'
import './BookPrint.css'

interface BookPrintProps {
  book: Book
}

export default function BookPrint({ book }: BookPrintProps) {
  return (
    <div className="book-print">
      {book.pages.map((page, index) => (
        <section className="print-page" key={page.id}>
          <LayoutRenderer
            content={page.content}
            layout={page.selectedLayout}
          />

          <p className="print-page-number">
            {index + 1}
          </p>
        </section>
      ))}
    </div>
  )
}
