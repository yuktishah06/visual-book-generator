
// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react'
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest'
import BookPreview from '../src/components/BookPreview'
import { createTestBook } from './fixtures/createTestBook'

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('BookPreview', () => {
  it('displays the first page of a 500-page book', () => {
    render(
      <BookPreview
        book={createTestBook(500)}
        isFinished={false}
        onBack={vi.fn()}
      />,
    )

    expect(screen.getByText('Chapter 1')).toBeInTheDocument()
    expect(screen.getByText('of 500')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Previous' }),
    ).toBeDisabled()
  })

  it('renders only the current page during preview', () => {
    const { container } = render(
      <BookPreview
        book={createTestBook(500)}
        isFinished={false}
        onBack={vi.fn()}
      />,
    )

    expect(
      container.querySelectorAll('.layout-page'),
    ).toHaveLength(1)

    expect(
      screen.queryByText('Chapter 500'),
    ).not.toBeInTheDocument()

    expect(
      container.querySelector('.book-print'),
    ).not.toBeInTheDocument()
  })

  it('navigates directly to the last page', () => {
    render(
      <BookPreview
        book={createTestBook(500)}
        isFinished={false}
        onBack={vi.fn()}
      />,
    )

    fireEvent.change(
      screen.getByRole('combobox', { name: 'Page' }),
      {
        target: { value: '499' },
      },
    )

    expect(
      screen.getByText('Chapter 500'),
    ).toBeInTheDocument()

    expect(
      screen.queryByText('Chapter 1'),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Next' }),
    ).toBeDisabled()
  })

  it('navigates between consecutive pages', () => {
    render(
      <BookPreview
        book={createTestBook(3)}
        isFinished={false}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Next' }),
    )

    expect(screen.getByText('Chapter 2')).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Previous' }),
    )

    expect(screen.getByText('Chapter 1')).toBeInTheDocument()
  })

  it('handles a single-page book', () => {
    render(
      <BookPreview
        book={createTestBook(1)}
        isFinished={false}
        onBack={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Previous' }),
    ).toBeDisabled()

    expect(
      screen.getByRole('button', { name: 'Next' }),
    ).toBeDisabled()
  })

  it('only offers PDF export for a finished book', () => {
    const book = createTestBook(2)

    const { rerender } = render(
      <BookPreview
        book={book}
        isFinished={false}
        onBack={vi.fn()}
      />,
    )

    expect(
      screen.queryByRole('button', { name: 'Export PDF' }),
    ).not.toBeInTheDocument()

    rerender(
      <BookPreview
        book={book}
        isFinished={true}
        onBack={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Export PDF' }),
    ).toBeEnabled()
  })

  it('returns to the editor when requested', () => {
    const onBack = vi.fn()

    render(
      <BookPreview
        book={createTestBook(2)}
        isFinished={false}
        onBack={onBack}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', { name: /Back to editor/i }),
    )

    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('prepares all pages for export and cleans up afterward', async () => {
    const originalTitle = document.title

    const print = vi
      .spyOn(window, 'print')
      .mockImplementation(() => {
        expect(
          document.querySelectorAll('.book-print .print-page'),
        ).toHaveLength(3)

        expect(document.title).toBe('Sample Book')
      })

    const { container } = render(
      <BookPreview
        book={createTestBook(3)}
        isFinished={true}
        onBack={vi.fn()}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Export PDF' }),
    )

    await waitFor(() => {
      expect(print).toHaveBeenCalledTimes(1)
    })

    expect(
      container.querySelector('.book-print'),
    ).not.toBeInTheDocument()

    expect(document.title).toBe(originalTitle)

    expect(
      screen.getByRole('button', { name: 'Export PDF' }),
    ).toBeEnabled()
  })

  it('does not print when an image fails to decode', async () => {
    const book = createTestBook(1)

    book.pages[0].content.push({
      id: 'test-image',
      type: 'image',
      src: 'data:image/png;base64,invalid',
      filename: 'test.png',
      alt: 'Test image',
      width: 100,
      height: 100,
    })

    book.pages[0].selectedLayout.placements.push({
      contentId: 'test-image',
      column: 1,
      columnSpan: 1,
      row: 3,
      rowSpan: 1,
      variant: 'image',
    })

    const originalDecode = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      'decode',
    )

    Object.defineProperty(
      HTMLImageElement.prototype,
      'decode',
      {
        configurable: true,
        value: vi.fn().mockRejectedValue(
          new Error('Image decoding failed'),
        ),
      },
    )

    const print = vi
      .spyOn(window, 'print')
      .mockImplementation(() => {})

    try {
      render(
        <BookPreview
          book={book}
          isFinished={true}
          onBack={vi.fn()}
        />,
      )

      fireEvent.click(
        screen.getByRole('button', { name: 'Export PDF' }),
      )

      expect(
        await screen.findByRole('alert'),
      ).toHaveTextContent('Could not prepare the PDF')

      expect(print).not.toHaveBeenCalled()

      expect(
        screen.getByRole('button', { name: 'Export PDF' }),
      ).toBeEnabled()
    } finally {
      if (originalDecode) {
        Object.defineProperty(
          HTMLImageElement.prototype,
          'decode',
          originalDecode,
        )
      } else {
        Reflect.deleteProperty(
          HTMLImageElement.prototype,
          'decode',
        )
      }
    }
  })
})
