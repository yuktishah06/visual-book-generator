import { useEffect, useRef, useState } from 'react'
import type {
  Book,
  BookContext,
  BookPage,
  ContentBlock,
  Layout,
} from '../shared/types'
import BookSetup from './components/BookSetup'
import BookDetailsEditor from './components/BookDetailsEditor'
import PageEditor from './components/PageEditor'
import LayoutOptions from './components/LayoutOptions'
import BookPreview from './components/BookPreview'
import { getPageTextLength, getValidContent } from './utils/layouts'
import { MAX_PAGE_TEXT_LENGTH } from '../shared/limits'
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
  const [isEditingDetails, setIsEditingDetails] = useState(false)
  const generationRef = useRef<AbortController | null>(null)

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
    setIsEditingDetails(false)
  }

  function handleUpdateBookContext(context: BookContext) {
    if (!book) return

    const hasChanged =
      book.context.title !== context.title ||
      book.context.objective !== context.objective

    if (hasChanged) {
      setBook((currentBook) => {
        if (!currentBook) return currentBook

        return {
          ...currentBook,
          context,
        }
      })

      setLayoutOptions([])
      setGenerationError('')
    }

    setIsEditingDetails(false)
  }

  function handleContentChange(content: ContentBlock[]) {
    setDraftContent(content)
    setLayoutOptions([])
    setGenerationError('')
  }

  async function handleGenerateLayouts() {
    const content = getValidContent(draftContent)

    if (
      !book ||
      content.length === 0 ||
      getPageTextLength(content) > MAX_PAGE_TEXT_LENGTH ||
      isGenerating ||
      isUploading ||
      isEditingDetails
    ) {
      return
    }

    const controller = new AbortController()
    generationRef.current = controller

    setIsGenerating(true)
    setGenerationError('')
    setLayoutOptions([])

    try {
      const layouts = await generateLayouts(
        book.context,
        content,
        controller.signal,
      )

      if (!controller.signal.aborted) setLayoutOptions(layouts)
    } catch (error) {
      if (controller.signal.aborted) return

      setGenerationError(
        error instanceof Error
          ? error.message
          : 'Could not generate layouts. Please try again.',
      )
    } finally {
      if (generationRef.current === controller) {
        generationRef.current = null
        setIsGenerating(false)
      }
    }
  }

  function handleCancelGeneration() {
    generationRef.current?.abort()
    generationRef.current = null
    setIsGenerating(false)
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

  function handleUndoLastPage() {
    const lastPage = book?.pages.at(-1)

    // Never overwrite a draft the user is still working on.
    if (!book || !lastPage || getValidContent(draftContent).length > 0) return

    setBook({ ...book, pages: book.pages.slice(0, -1) })
    setDraftContent(lastPage.content)
    setLayoutOptions([])
    setGenerationError('')
  }

  const hasContent = getValidContent(draftContent).length > 0
  const isOverTextLimit = getPageTextLength(draftContent) > MAX_PAGE_TEXT_LENGTH

  const hasBookContent = (book?.pages.length ?? 0) > 0 || hasContent

  useEffect(() => {
    if (!hasBookContent) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [hasBookContent])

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
            <div className="book-title-row">
              <h1>{book.context.title || 'Untitled book'}</h1>

              {!isEditingDetails && (
                <button
                  type="button"
                  className="secondary-button"
                  disabled={isGenerating || isUploading}
                  onClick={() => setIsEditingDetails(true)}
                >
                  Edit details
                </button>
              )}
            </div>

            {isEditingDetails ? (
              <BookDetailsEditor
                context={book.context}
                onSave={handleUpdateBookContext}
                onCancel={() => setIsEditingDetails(false)}
              />
            ) : (
              book.context.objective && <p>{book.context.objective}</p>
            )}

            <p className="page-count" aria-live="polite">
              {book.pages.length} {book.pages.length === 1 ? 'page' : 'pages'}{' '}
              created
            </p>

            {book.pages.length > 0 && (
              <div className="book-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={isGenerating || isUploading || isEditingDetails}
                  onClick={() => setView('preview')}
                >
                  Preview book
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  disabled={
                    isGenerating ||
                    isUploading ||
                    hasContent ||
                    isEditingDetails
                  }
                  onClick={handleUndoLastPage}
                >
                  Undo last page
                </button>

                <button
                  type="button"
                  className="primary-button"
                  disabled={
                    isGenerating ||
                    isUploading ||
                    hasContent ||
                    isEditingDetails
                  }
                  onClick={() => setView('finished')}
                >
                  Finish book
                </button>

                {hasContent && (
                  <p className="finish-help">
                    Complete the current page before finishing the book or
                    undoing the last page.
                  </p>
                )}
              </div>
            )}

            <PageEditor
              key={book.pages.length}
              pageNumber={book.pages.length + 1}
              content={draftContent}
              onContentChange={handleContentChange}
              disabled={isGenerating || isEditingDetails}
              onUploadingChange={setIsUploading}
            />

            <div className="generation-actions">
              {isGenerating && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleCancelGeneration}
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                className="primary-button"
                disabled={
                  !hasContent ||
                  isOverTextLimit ||
                  isUploading ||
                  isGenerating ||
                  isEditingDetails
                }
                onClick={handleGenerateLayouts}
              >
                {isGenerating ? 'Generating layouts' : 'Generate layouts'}
              </button>
            </div>

            {isGenerating && (
              <p className="generation-status" role="status">
                Designing two layouts for your page. This may take a few
                seconds.
              </p>
            )}

            {generationError && (
              <p className="generation-error" role="alert">
                {generationError}
              </p>
            )}

            {layoutOptions.length > 0 &&
              !isUploading &&
              !isGenerating &&
              !isEditingDetails && (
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
