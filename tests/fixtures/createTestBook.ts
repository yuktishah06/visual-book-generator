
import type {
  Book,
  BookPage,
  ContentBlock,
  Layout,
} from '../../shared/types'

export function createTestBook(pageCount: number): Book {
  const pages: BookPage[] = Array.from(
    { length: pageCount },
    (_, index) => {
      const pageNumber = index + 1

      const content: ContentBlock[] = [
        {
          id: `heading-${pageNumber}`,
          type: 'text',
          text: `Chapter ${pageNumber}`,
        },
        {
          id: `body-${pageNumber}`,
          type: 'text',
          text: `This is the content of page ${pageNumber}.`,
        },
      ]

      const selectedLayout: Layout = {
        id: `layout-${pageNumber}`,
        name: 'Editorial layout',
        reasoning: 'A clear heading followed by supporting text.',
        columns: 1,
        placements: [
          {
            contentId: `heading-${pageNumber}`,
            column: 1,
            columnSpan: 1,
            row: 1,
            rowSpan: 1,
            variant: 'heading',
          },
          {
            contentId: `body-${pageNumber}`,
            column: 1,
            columnSpan: 1,
            row: 2,
            rowSpan: 1,
            variant: 'body',
          },
        ],
        style: {
          accentColor: '#334155',
          typography: 'serif',
          spacing: 'normal',
        },
      }

      return {
        id: `page-${pageNumber}`,
        content,
        selectedLayout,
      }
    },
  )

  return {
    id: 'test-book',
    context: {
      title: 'Sample Book',
      objective: 'A simple editorial book for testing.',
    },
    pages,
  }
}
