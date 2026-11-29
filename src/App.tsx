
import { useState } from 'react'
import type {
  Book,
  BookContext,
  ContentBlock,
} from '../shared/types'
import BookSetup from './components/BookSetup'
import PageEditor from './components/PageEditor'
import './App.css'

function App() {
  const [book, setBook] = useState<Book | null>(null)
  const [draftContent, setDraftContent] = useState<ContentBlock[]>([])

  function handleCreateBook(context: BookContext) {
    setBook({
      id: crypto.randomUUID(),
      context,
      pages: [],
    })
    setDraftContent([])
  }

  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <span className="app-name">Visual Book Generator</span>
        </div>
      </header>

      <main className="app">
        {book === null ? (
          <BookSetup onCreateBook={handleCreateBook} />
        ) : (
          <section className="book-workspace">
            <h1>{book.context.title || 'Untitled book'}</h1>

            {book.context.objective && (
              <p>{book.context.objective}</p>
            )}

            <p className="page-count">
              {book.pages.length}{' '}
              {book.pages.length === 1 ? 'page' : 'pages'} created
            </p>

            <PageEditor
              pageNumber={book.pages.length + 1}
              content={draftContent}
              onContentChange={setDraftContent}
            />
          </section>
        )}
      </main>
    </>
  )
}

export default App
