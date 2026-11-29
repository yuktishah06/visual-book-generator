
import { useState } from 'react'
import type {
  Book,
  BookContext,
  ContentBlock,
  Layout,
} from '../shared/types'
import BookSetup from './components/BookSetup'
import PageEditor from './components/PageEditor'
import LayoutRenderer from './components/LayoutRenderer'
import {
  createSampleLayout,
  getValidContent,
} from './utils/layouts'
import './App.css'

function App() {
  const [book, setBook] = useState<Book | null>(null)
  const [draftContent, setDraftContent] = useState<ContentBlock[]>([])
  const [previewLayout, setPreviewLayout] = useState<Layout | null>(null)

  function handleCreateBook(context: BookContext) {
    setBook({
      id: crypto.randomUUID(),
      context,
      pages: [],
    })

    setDraftContent([])
    setPreviewLayout(null)
  }

  function handleContentChange(content: ContentBlock[]) {
    setDraftContent(content)
    setPreviewLayout(null)
  }

  function handlePreviewLayout() {
    const content = getValidContent(draftContent)

    if (content.length === 0) return

    setPreviewLayout(createSampleLayout(content))
  }

  const hasContent = getValidContent(draftContent).length > 0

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
              onContentChange={handleContentChange}
            />

            <div className="generation-actions">
              <button
                type="button"
                className="primary-button"
                disabled={!hasContent}
                onClick={handlePreviewLayout}
              >
                Preview layout
              </button>
            </div>

            {previewLayout && (
              <section className="layout-preview">
                <h2>Layout preview</h2>

                <LayoutRenderer
                  content={draftContent}
                  layout={previewLayout}
                />
              </section>
            )}
          </section>
        )}
      </main>
    </>
  )
}

export default App
