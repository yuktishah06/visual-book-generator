import type { ContentBlock } from '../../shared/types'

export function getValidContent(content: ContentBlock[]): ContentBlock[] {
  return content.filter(
    (block) => block.type === 'image' || block.text.trim().length > 0,
  )
}

// Counted the same way as the server, which trims each text block.
export function getPageTextLength(content: ContentBlock[]): number {
  return content.reduce(
    (total, block) =>
      total + (block.type === 'text' ? block.text.trim().length : 0),
    0,
  )
}
