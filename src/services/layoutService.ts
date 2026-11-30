
import type {
  BookContext,
  ContentBlock,
  ContentInput,
  GenerateLayoutsRequest,
  GenerateLayoutsResponse,
  Layout,
} from '../../shared/types'
import { prepareImageForAI } from '../utils/images'

const MAX_CONTENT_BLOCKS = 30
const MAX_IMAGE_DATA_LENGTH = 2_000_000
const MAX_REQUEST_SIZE = 15 * 1024 * 1024

export async function generateLayouts(
  context: BookContext,
  content: ContentBlock[],
): Promise<Layout[]> {
  if (content.length > MAX_CONTENT_BLOCKS) {
    throw new Error('A page can contain up to 30 content blocks.')
  }

  const preparedContent: ContentInput[] = []

  for (const block of content) {
    if (block.type === 'text') {
      preparedContent.push(block)
    } else {
      const dataUrl = await prepareImageForAI(block)

      if (dataUrl.length > MAX_IMAGE_DATA_LENGTH) {
        throw new Error(`Could not prepare ${block.filename} for generation.`)
      }

      preparedContent.push({
        id: block.id,
        type: 'image',
        alt: block.alt,
        width: block.width,
        height: block.height,
        dataUrl,
      })
    }
  }

  const request: GenerateLayoutsRequest = {
    context,
    content: preparedContent,
  }

  const body = JSON.stringify(request)

  if (new Blob([body]).size > MAX_REQUEST_SIZE) {
    throw new Error('This page is too large. Try removing some content.')
  }

  const response = await fetch('/api/layouts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body,
  })

  if (!response.ok) {
    const result = await response.json().catch(() => null)

    throw new Error(
      result?.error || 'Could not generate layouts. Please try again.',
    )
  }

  const result: GenerateLayoutsResponse = await response.json()

  return result.layouts
}
