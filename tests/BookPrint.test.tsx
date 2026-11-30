
// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import {
  render,
  cleanup,
} from '@testing-library/react'
import {
  describe,
  it,
  expect,
  afterEach,
} from 'vitest'
import BookPrint from '../src/components/BookPrint'
import { createTestBook } from './fixtures/createTestBook'

afterEach(cleanup)

describe('BookPrint', () => {
  it('renders all completed pages in order', () => {
    const { container } = render(
      <BookPrint book={createTestBook(5)} />,
    )

    const pages = container.querySelectorAll('.print-page')

    expect(pages).toHaveLength(5)

    pages.forEach((page, index) => {
      expect(page).toHaveTextContent(`Chapter ${index + 1}`)

      expect(page).toHaveTextContent(
        `This is the content of page ${index + 1}.`,
      )
    })
  })

  it('renders all 500 pages for PDF export', () => {
    const { container } = render(
      <BookPrint book={createTestBook(500)} />,
    )

    const pages = container.querySelectorAll('.print-page')

    expect(pages).toHaveLength(500)

    expect(pages[0]).toHaveTextContent('Chapter 1')
    expect(pages[249]).toHaveTextContent('Chapter 250')
    expect(pages[499]).toHaveTextContent('Chapter 500')
  })
})
