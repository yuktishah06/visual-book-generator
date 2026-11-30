
import type { Book } from '../../shared/types'
import LayoutRenderer from './LayoutRenderer'
import './BookPrint.css'

interface BookPrintProps {
  book: Book
}

export default function BookPrint({ book }: BookPrintProps) {
  return (
    <div className="book-print">
      {book.pages.map((page) => (
        <section
          className="print-page"
          key={page.id}
        >
          <LayoutRenderer
            content={page.content}
            layout={page.selectedLayout}
          />
        </section>
      ))}
    </div>
  )
}
