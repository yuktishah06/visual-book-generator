import { describe, it, expect } from 'vitest'
import { generateLayoutsRequestSchema } from '../server/schemas'
import {
  MAX_BOOK_TITLE_LENGTH,
  MAX_BOOK_OBJECTIVE_LENGTH,
  MAX_PAGE_TEXT_LENGTH,
  MAX_TEXT_BLOCK_LENGTH,
  MAX_CONTENT_BLOCKS,
  MAX_CONTENT_ID_LENGTH,
  MAX_IMAGE_ALT_LENGTH,
} from '../shared/limits'

function createRequest() {
  return {
    context: {
      title: 'Sample Book',
      objective: 'An editorial travel book.',
    },
    content: [
      {
        id: 'text-1',
        type: 'text' as const,
        text: 'Sample content',
      },
    ],
  }
}

describe('Layout generation request validation', () => {
  it('accepts a valid request', () => {
    expect(
      generateLayoutsRequestSchema.safeParse(createRequest()).success,
    ).toBe(true)
  })

  it('rejects empty content', () => {
    const request = {
      ...createRequest(),
      content: [],
    }

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects whitespace-only text', () => {
    const request = createRequest()
    request.content[0].text = '   '

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects a title exceeding the shared limit', () => {
    const request = createRequest()
    request.context.title = 'a'.repeat(MAX_BOOK_TITLE_LENGTH + 1)

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects an objective exceeding the shared limit', () => {
    const request = createRequest()
    request.context.objective = 'a'.repeat(MAX_BOOK_OBJECTIVE_LENGTH + 1)

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects a text block exceeding the shared limit', () => {
    const request = createRequest()
    request.content[0].text = 'a'.repeat(MAX_TEXT_BLOCK_LENGTH + 1)

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects a content ID exceeding the shared limit', () => {
    const request = createRequest()
    request.content[0].id = 'a'.repeat(MAX_CONTENT_ID_LENGTH + 1)

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects image alt text exceeding the shared limit', () => {
    const request = {
      ...createRequest(),
      content: [
        {
          id: 'image-1',
          type: 'image' as const,
          alt: 'a'.repeat(MAX_IMAGE_ALT_LENGTH + 1),
          width: 800,
          height: 600,
          dataUrl: 'data:image/jpeg;base64,AAAA',
        },
      ],
    }

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects pages whose combined text exceeds the page limit', () => {
    const half = 'a'.repeat(MAX_PAGE_TEXT_LENGTH / 2 + 1)
    const request = {
      ...createRequest(),
      content: [
        { id: 'text-1', type: 'text' as const, text: half },
        { id: 'text-2', type: 'text' as const, text: half },
      ],
    }

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })

  it('rejects requests exceeding the content block limit', () => {
    const request = {
      ...createRequest(),
      content: Array.from({ length: MAX_CONTENT_BLOCKS + 1 }, (_, index) => ({
        id: `text-${index}`,
        type: 'text' as const,
        text: 'Sample content',
      })),
    }

    expect(generateLayoutsRequestSchema.safeParse(request).success).toBe(false)
  })
})
