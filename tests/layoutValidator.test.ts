import { describe, expect, it } from 'vitest'
import type { Layout } from '../shared/types'
import {
  generateLayoutsRequestSchema,
  type GenerateLayoutsRequest,
} from '../server/schemas'
import { validateLayouts } from '../server/layoutValidator'

const content: GenerateLayoutsRequest['content'] = [
  {
    id: 'text-1',
    type: 'text',
    text: 'Our latest collection',
  },
  {
    id: 'image-1',
    type: 'image',
    alt: 'Product photograph',
    width: 800,
    height: 600,
    dataUrl: 'data:image/jpeg;base64,AAAA',
  },
]

function createLayouts(): Layout[] {
  return [
    {
      id: 'layout-1',
      name: 'Vertical layout',
      reasoning: 'Content arranged vertically.',
      columns: 2,
      style: {
        accentColor: '#1f2937',
        typography: 'sans-serif',
        spacing: 'normal',
      },
      placements: [
        {
          contentId: 'text-1',
          column: 1,
          columnSpan: 2,
          row: 1,
          rowSpan: 1,
          variant: 'heading',
        },
        {
          contentId: 'image-1',
          column: 1,
          columnSpan: 2,
          row: 2,
          rowSpan: 1,
          variant: 'image',
        },
      ],
    },
    {
      id: 'layout-2',
      name: 'Side-by-side layout',
      reasoning: 'Content arranged side-by-side',
      columns: 2,
      style: {
        accentColor: '#1f2937',
        typography: 'sans-serif',
        spacing: 'normal',
      },
      placements: [
        {
          contentId: 'text-1',
          column: 1,
          columnSpan: 1,
          row: 1,
          rowSpan: 1,
          variant: 'heading',
        },
        {
          contentId: 'image-1',
          column: 2,
          columnSpan: 1,
          row: 1,
          rowSpan: 1,
          variant: 'image',
        },
      ],
    },
  ]
}

describe('validateLayouts', () => {
  it('accepts valid layouts', () => {
    expect(validateLayouts(createLayouts(), content)).toEqual([])
  })

  it('rejects a missing content block', () => {
    const layouts = createLayouts()
    layouts[0].placements.pop()

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Missing placement for image-1.',
    )
  })

  it('rejects unknown content IDs', () => {
    const layouts = createLayouts()
    layouts[0].placements[0].contentId = 'unknown'

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Unknown content ID: unknown.',
    )
  })

  it('rejects duplicate placements', () => {
    const layouts = createLayouts()
    layouts[0].placements.push({
      ...layouts[0].placements[0],
    })

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Duplicate placement for text-1.',
    )
  })

  it('rejects placements outside the grid', () => {
    const layouts = createLayouts()
    layouts[0].placements[0].column = 2

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Invalid grid position for text-1.',
    )
  })

  it('rejects overlapping placements', () => {
    const layouts = createLayouts()
    layouts[1].placements[1].column = 1

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 2: Overlapping placement at row 1, column 1.',
    )
  })

  it('rejects an image with a text variant', () => {
    const layouts = createLayouts()
    layouts[0].placements[1].variant = 'body'

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Invalid variant for image-1.',
    )
  })

  it('rejects layouts with more than four columns', () => {
    const layouts = createLayouts()
    layouts[0].columns = 5

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Layout must have between 1 and 4 columns.',
    )
  })

  it('rejects empty rows', () => {
    const layouts = createLayouts()

    layouts[1].placements[0].row = 2
    layouts[1].placements[1].row = 2

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 2: Empty row at position 1.',
    )
  })

  it('requires exactly two layouts', () => {
    const layouts = createLayouts().slice(0, 1)

    expect(validateLayouts(layouts, content)).toContain(
      'Exactly two layouts are required.',
    )
  })

  it('rejects identical arrangements', () => {
    const layouts = createLayouts()

    layouts[1] = {
      ...layouts[0],
      id: 'different-id',
      name: 'Different name',
    }

    expect(validateLayouts(layouts, content)).toContain(
      'The two layouts must be different.',
    )
  })

  it('rejects equivalent layouts with different column counts', () => {
    const layouts = createLayouts()

    layouts[1] = {
      ...layouts[0],
      id: 'layout-2',
      columns: 1,
      placements: layouts[0].placements.map((placement) => ({
        ...placement,
        column: 1,
        columnSpan: 1,
      })),
    }

    expect(validateLayouts(layouts, content)).toContain(
      'The two layouts must be different.',
    )
  })

  it('rejects invalid accent colors', () => {
    const layouts = createLayouts()
    layouts[0].style.accentColor = 'invalid'

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Invalid accent color.',
    )
  })

  it('rejects accent colors that are too light to read on white', () => {
    const layouts = createLayouts()
    layouts[0].style.accentColor = '#F5D76E'

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Accent color #F5D76E is too light to read on a white background. Use a darker color.',
    )
  })

  it('accepts accent colors that meet the large-text contrast ratio', () => {
    const layouts = createLayouts()
    layouts[0].style.accentColor = '#949494'
    layouts[1].style.accentColor = '#16A34A'

    expect(validateLayouts(layouts, content)).toEqual([])
  })

  it('rejects identical arrangements with different styles', () => {
    const layouts = createLayouts()

    layouts[1] = {
      ...layouts[0],
      id: 'layout-2',
      style: {
        accentColor: '#991b1b',
        typography: 'serif',
        spacing: 'relaxed',
      },
    }

    expect(validateLayouts(layouts, content)).toContain(
      'The two layouts must be different.',
    )
  })

  describe('with a single content block', () => {
    const singleContent = [content[0]]

    function createSingleBlockLayout(style: Layout['style']): Layout {
      return {
        id: 'layout',
        name: 'Single block',
        reasoning: 'Only one block.',
        columns: 1,
        style,
        placements: [
          {
            contentId: 'text-1',
            column: 1,
            columnSpan: 1,
            row: 1,
            rowSpan: 1,
            variant: 'body',
          },
        ],
      }
    }

    it('accepts layouts that differ only in style', () => {
      const layouts = [
        createSingleBlockLayout({
          accentColor: '#1f2937',
          typography: 'serif',
          spacing: 'relaxed',
        }),
        createSingleBlockLayout({
          accentColor: '#1f2937',
          typography: 'sans-serif',
          spacing: 'compact',
        }),
      ]

      expect(validateLayouts(layouts, singleContent)).toEqual([])
    })

    it('rejects layouts that are identical including style', () => {
      const layouts = [
        createSingleBlockLayout({
          accentColor: '#1F2937',
          typography: 'serif',
          spacing: 'normal',
        }),
        createSingleBlockLayout({
          accentColor: '#1f2937',
          typography: 'serif',
          spacing: 'normal',
        }),
      ]

      expect(validateLayouts(layouts, singleContent)).toEqual([
        'The two layouts must be different. With a single content block, use a different font style, accent color or spacing.',
      ])
    })
  })

  it('accepts an image spanning multiple rows beside related text', () => {
    const layouts = createLayouts()

    const extendedContent: GenerateLayoutsRequest['content'] = [
      ...content,
      {
        id: 'text-2',
        type: 'text',
        text: 'Explore the details of our latest collection.',
      },
    ]

    layouts[0].placements.push({
      contentId: 'text-2',
      column: 1,
      columnSpan: 2,
      row: 3,
      rowSpan: 1,
      variant: 'body',
    })

    layouts[1].placements[1].rowSpan = 2

    layouts[1].placements.push({
      contentId: 'text-2',
      column: 1,
      columnSpan: 1,
      row: 2,
      rowSpan: 1,
      variant: 'body',
    })

    expect(validateLayouts(layouts, extendedContent)).toEqual([])
  })

  it('rejects overlapping placements caused by vertical spanning', () => {
    const layouts = createLayouts()

    layouts[0].placements[0].rowSpan = 2

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Overlapping placement at row 2, column 1.',
    )
  })

  it.each([0, -1, 1.5])('rejects an invalid row span of %s', (rowSpan) => {
    const layouts = createLayouts()

    layouts[0].placements[0].rowSpan = rowSpan

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Invalid grid position for text-1.',
    )
  })

  it('rejects a row span extending beyond the grid', () => {
    const layouts = createLayouts()

    layouts[0].placements[1].rowSpan = 2

    expect(validateLayouts(layouts, content)).toContain(
      'Layout 1: Invalid grid position for image-1.',
    )
  })

  it('recognizes rows occupied through vertical spanning', () => {
    const layouts = createLayouts()

    layouts[1].placements[1].rowSpan = 2

    expect(validateLayouts(layouts, content)).toEqual([])
  })

  it('recognizes layouts with different vertical allocations', () => {
    const layouts = createLayouts()

    layouts[0] = {
      ...layouts[1],
      id: 'layout-1',
      placements: layouts[1].placements.map((placement) => ({
        ...placement,
      })),
    }

    layouts[1].placements[1].rowSpan = 2

    expect(validateLayouts(layouts, content)).toEqual([])
  })
})

describe('generateLayoutsRequestSchema', () => {
  it('rejects duplicate content IDs', () => {
    const result = generateLayoutsRequestSchema.safeParse({
      context: {
        title: '',
        objective: '',
      },
      content: [content[0], content[0]],
    })

    expect(result.success).toBe(false)
  })
})
