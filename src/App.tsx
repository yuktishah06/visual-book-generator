
import { useState } from 'react'
import type { Book, BookContext } from '../shared/types'
import BookSetup from './components/BookSetup'
import './App.css'

function App() {
  const [book, setBook] = useState<Book | null>(null)

  function handleCreateBook(context: BookContext) {
    setBook({
      id: crypto.randomUUID(),
      context,
      pages: [],
    })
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
              {book.pages.length} pages created
            </p>

            <div className="empty-state">
              <h2>Create your first page</h2>
              <p>Start building your book by adding text and images.</p>
            </div>
          </section>
        )}
      </main>
    </>
  )
}

export default App
