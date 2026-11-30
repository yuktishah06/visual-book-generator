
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
import BookPreview from './components/BookPreview'
import { getValidContent } from './utils/layouts'
import { generateLayouts } from './services/layoutService'
import './App.css'

function App() {
  const [book, setBook] = useState<Book | null>(null)
  const [draftContent, setDraftContent] = useState<ContentBlock[]>([])
  const [layoutOptions, setLayoutOptions] = useState<Layout[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationError, setGenerationError] = useState('')
  const [view, setView] = useState<'editor' | 'preview' | 'finished'>('editor')

  function handleCreateBook(context: BookContext) {
    setBook({
      id: crypto.randomUUID(),
      context,
      pages: [],
    })

    setDraftContent([])
    setLayoutOptions([])
    setGenerationError('')
    setView('editor')
  }

  function handleContentChange(content: ContentBlock[]) {
    setDraftContent(content)
    setLayoutOptions([])
    setGenerationError('')
  }

  async function handleGenerateLayouts() {
    const content = getValidContent(draftContent)

    if (!book || content.length === 0 || isGenerating || isUploading) {
      return
    }

    setIsGenerating(true)
    setGenerationError('')
    setLayoutOptions([])

    try {
      const layouts = await generateLayouts(book.context, content)
      setLayoutOptions(layouts)
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : 'Could not generate layouts. Please try again.',
      )
    } finally {
      setIsGenerating(false)
    }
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
    setGenerationError('')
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
        ) : view !== 'editor' ? (
          <BookPreview
            book={book}
            isFinished={view === 'finished'}
            onBack={() => setView('editor')}
          />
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

            {book.pages.length > 0 && (
              <div className="book-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={isGenerating || isUploading}
                  onClick={() => setView('preview')}
                >
                  Preview book
                </button>

                <button
                  type="button"
                  className="primary-button"
                  disabled={
                    isGenerating ||
                    isUploading ||
                    hasContent
                  }
                  onClick={() => setView('finished')}
                >
                  Finish book
                </button>

                {hasContent && (
                  <p className="finish-help">
                    Complete the current page before finishing the book.
                  </p>
                )}
              </div>
            )}

            <PageEditor
              key={book.pages.length}
              pageNumber={book.pages.length + 1}
              content={draftContent}
              onContentChange={handleContentChange}
              disabled={isGenerating}
              onUploadingChange={setIsUploading}
            />

            <div className="generation-actions">
              <button
                type="button"
                className="primary-button"
                disabled={!hasContent || isUploading || isGenerating}
                onClick={handleGenerateLayouts}
              >
                {isGenerating ? 'Generating layouts' : 'Generate layouts'}
              </button>
            </div>

            {isGenerating && (
              <p className="generation-status" role="status">
                Designing two layouts for your page. This may take a few seconds.
              </p>
            )}

            {generationError && (
              <p className="generation-error" role="alert">
                {generationError}
              </p>
            )}

            {layoutOptions.length > 0 && !isUploading && !isGenerating && (
              <LayoutOptions
                content={getValidContent(draftContent)}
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
