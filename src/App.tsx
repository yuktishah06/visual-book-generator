
import { useState } from 'react'
import type {
  Book,
  BookContext,
  BookPage,
  ContentBlock,
  Layout,
} from '../shared/types'
import BookSetup from './components/BookSetup'
import PageEditor from './components/PageEditor'
import LayoutOptions from './components/LayoutOptions'
import {
  createSampleLayouts,
  getValidContent,
} from './utils/layouts'
import './App.css'

function App() {
  const [book, setBook] = useState<Book | null>(null)
  const [draftContent, setDraftContent] = useState<ContentBlock[]>([])
  const [layoutOptions, setLayoutOptions] = useState<Layout[]>([])
  const [isUploading, setIsUploading] = useState(false)

  function handleCreateBook(context: BookContext) {
    setBook({
      id: crypto.randomUUID(),
      context,
      pages: [],
    })

    setDraftContent([])
    setLayoutOptions([])
  }

  function handleContentChange(content: ContentBlock[]) {
    setDraftContent(content)
    setLayoutOptions([])
  }

  function handleGenerateLayouts() {
    const content = getValidContent(draftContent)

    if (content.length === 0) return

    setLayoutOptions(createSampleLayouts(content))
  }

  function handleSelectLayout(layout: Layout) {
    const content = getValidContent(draftContent)

    if (content.length === 0) return

    const page: BookPage = {
      id: crypto.randomUUID(),
      content,
      selectedLayout: layout,
    }

    setBook((currentBook) => {
      if (!currentBook) return currentBook

      return {
        ...currentBook,
        pages: [...currentBook.pages, page],
      }
    })

    setDraftContent([])
    setLayoutOptions([])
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

            <p className="page-count" aria-live="polite">
              {book.pages.length}{' '}
              {book.pages.length === 1 ? 'page' : 'pages'} created
            </p>

            <PageEditor
              key={book.pages.length}
              pageNumber={book.pages.length + 1}
              content={draftContent}
              onContentChange={handleContentChange}
              disabled={false}
              onUploadingChange={setIsUploading}
            />

            <div className="generation-actions">
              <button
                type="button"
                className="primary-button"
                disabled={!hasContent || isUploading}
                onClick={handleGenerateLayouts}
              >
                Generate layouts
              </button>
            </div>

            {layoutOptions.length > 0 && !isUploading && (
              <LayoutOptions
                content={draftContent}
                layouts={layoutOptions}
                onSelect={handleSelectLayout}
              />
            )}
          </section>
        )}
      </main>
    </>
  )
}

export default App
